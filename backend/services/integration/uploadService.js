import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
  GetObjectCommand,
} from "@aws-sdk/client-s3";
import { Upload } from "@aws-sdk/lib-storage";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import crypto from "crypto";
import path from "path";

/**
 * Object storage on DigitalOcean Spaces (S3-compatible).
 *
 * Callers still think in "container" + "blob name" (e.g. container "42-bucket"). That maps to a single
 * Spaces bucket (SPACES_BUCKET) with the container as the key prefix: key = `${container}/${blobName}`.
 * Objects are private; reads and browser uploads go through short-lived presigned URLs.
 *
 * The client is built lazily so a missing config can't take down server/worker boot.
 */
let _client = null;
let _clientOverride = null;

/** Test hook: inject a fake S3 client. */
export function __setStorageClientForTests(client) {
  _clientOverride = client;
}

function getSpacesConfig() {
  const { SPACES_ENDPOINT, SPACES_REGION, SPACES_KEY, SPACES_SECRET, SPACES_BUCKET } = process.env;
  if (!SPACES_ENDPOINT || !SPACES_KEY || !SPACES_SECRET || !SPACES_BUCKET) {
    throw new Error("DigitalOcean Spaces environment variables are not set properly.");
  }
  return {
    endpoint: SPACES_ENDPOINT,
    region: SPACES_REGION || "nyc3",
    accessKeyId: SPACES_KEY,
    secretAccessKey: SPACES_SECRET,
    bucket: SPACES_BUCKET,
  };
}

function getClient() {
  if (_clientOverride) return _clientOverride;
  if (!_client) {
    const { endpoint, region, accessKeyId, secretAccessKey } = getSpacesConfig();
    _client = new S3Client({ endpoint, region, credentials: { accessKeyId, secretAccessKey } });
  }
  return _client;
}

const getBucket = () => getSpacesConfig().bucket;
const objectKey = (containerName, blobName) => `${containerName}/${blobName}`;

const isNotFound = (error) =>
  error?.name === "NotFound" || error?.name === "NoSuchKey" || error?.$metadata?.httpStatusCode === 404;

/**
 * Sanitizes a filename to prevent directory traversal and other security issues
 * @param {string} filename - The original filename
 * @returns {string} - Sanitized filename
 */
function sanitizeFileName(filename) {
  // Remove any path components
  const sanitized = path.basename(filename);
  // Replace any potentially dangerous characters
  return sanitized.replace(/[^a-zA-Z0-9_.-]/g, "_");
}

/**
 * Generates a unique filename with timestamp and random string
 * @param {string} originalFilename - The original filename
 * @returns {string} - Unique filename
 */
function generateUniqueFilename(originalFilename) {
  const timestamp = Date.now();
  const randomString = crypto.randomBytes(8).toString("hex");
  const ext = path.extname(originalFilename);
  const baseName = path.basename(originalFilename, ext);
  return `${baseName}-${timestamp}-${randomString}${ext}`;
}

/**
 * Validates file type against allowed extensions
 * @param {string} filename - The filename to validate
 * @param {Array<string>} allowedExtensions - List of allowed file extensions
 * @returns {boolean} - Whether the file type is allowed
 */
function validateFileType(
  filename,
  allowedExtensions = ["pdf", "jpg", "jpeg", "png", "docx"]
) {
  const ext = path.extname(filename).toLowerCase().substring(1);
  return allowedExtensions.includes(ext);
}

/**
 * Uploads a single file to object storage (DigitalOcean Spaces)
 * @param {object} file - The file object from request.file()
 * @param {string} containerName - The container name (key prefix)
 * @param {object} options - Additional options
 * @returns {Promise<object>} - Upload result with filename, size and checksum
 */
async function uploadSingleFile(file, containerName, options = {}) {
  const {
    maxSizeInMB = 10,
    allowedExtensions = ["pdf", "doc", "jpg", "jpeg", "png", "docx"],
    allowedMimeTypes = [
      "application/pdf",
      "application/msword",
      "image/jpeg",
      "image/png",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ],
    generateUniqueName = true,
  } = options;

  // Validate file
  if (!file) {
    throw new Error("No file provided");
  }

  // Sanitize and validate filename
  const safeFileName = sanitizeFileName(file.filename);
  if (!validateFileType(safeFileName, allowedExtensions)) {
    throw new Error(
      `File type not allowed. Allowed types: ${allowedExtensions.join(", ")}`
    );
  }

  // MIME type validation
  if (!allowedMimeTypes.includes(file.mimetype)) {
    throw new Error(
      `MIME type not allowed. Allowed types: ${allowedMimeTypes.join(", ")}`
    );
  }

  // TODO: Integrate malware scanning here if required for your environment

  const maxBytes = maxSizeInMB * 1024 * 1024;
  // 90 s – generous but bounded; prevents indefinite hangs when storage is slow
  const UPLOAD_TIMEOUT_MS = 90_000;

  // Generate filename up-front (needed before the upload branches below)
  const blobName = generateUniqueName
    ? generateUniqueFilename(safeFileName)
    : `${Date.now()}-${safeFileName}`;
  const Bucket = getBucket();
  const Key = objectKey(containerName, blobName);

  let fileSize = 0;
  let checksum;

  if (typeof file.toBuffer === 'function') {
    // ── attachFieldsToBody mode ──────────────────────────────────────────
    // @fastify/multipart already consumed the stream into memory; we can't
    // avoid that buffer, but we still enforce the size limit before uploading.
    const buffer = await file.toBuffer();
    fileSize = buffer.length;
    if (fileSize > maxBytes) {
      throw new Error(`File size exceeds ${maxSizeInMB}MB limit.`);
    }
    if (fileSize === 0) {
      throw new Error('Uploaded file is empty – no content was received.');
    }
    await getClient().send(
      new PutObjectCommand({ Bucket, Key, Body: buffer, ContentType: file.mimetype }),
      { abortSignal: AbortSignal.timeout(UPLOAD_TIMEOUT_MS) }
    );
    checksum = calculateChecksum(buffer);

  } else {
    // ── Stream mode (request.file() / request.files()) ──────────────────
    // Pipe the multipart stream through a Transform that:
    //   • enforces the size limit chunk-by-chunk (rejects early, no wasted I/O)
    //   • computes the MD5 checksum on-the-fly
    // lib-storage's Upload sends multipart parts as the data arrives, so we never
    // hold the full file in Node.js memory.
    const { Transform } = await import('stream');
    const hasher = crypto.createHash('md5');

    const sizeEnforcer = new Transform({
      transform(chunk, _encoding, callback) {
        fileSize += chunk.length;
        if (fileSize > maxBytes) {
          callback(new Error(`File size exceeds ${maxSizeInMB}MB limit.`));
          return;
        }
        hasher.update(chunk);
        callback(null, chunk);
      },
    });

    // Propagate upstream errors (e.g. client disconnects) into the Transform
    file.file.on('error', (err) => sizeEnforcer.destroy(err));
    file.file.pipe(sizeEnforcer);

    const upload = new Upload({
      client: getClient(),
      params: { Bucket, Key, Body: sizeEnforcer, ContentType: file.mimetype },
      queueSize: 2,
      partSize: 5 * 1024 * 1024, // S3 minimum part size
      leavePartsOnError: false,
    });
    const timer = setTimeout(() => upload.abort(), UPLOAD_TIMEOUT_MS);
    try {
      await upload.done();
    } finally {
      clearTimeout(timer);
    }

    if (fileSize === 0) {
      // Nothing was streamed — don't leave a zero-byte object behind.
      await deleteFile(containerName, blobName);
      throw new Error('Uploaded file is empty – no content was received.');
    }
    checksum = hasher.digest('hex');
  }

  // Log successful upload
  console.info(
    `[UPLOAD] File uploaded: ${blobName} (${fileSize} bytes) to ${Bucket}/${containerName} at ${new Date().toISOString()}`
  );

  // Objects are private, so there is no public URL — callers store `filename` and use getFileAccessUrl.
  return {
    url: `${getSpacesConfig().endpoint.replace(/^(https?:\/\/)/, `$1${Bucket}.`)}/${Key}`,
    filename: blobName,
    originalName: file.filename,
    size: fileSize,
    contentType: file.mimetype,
    checksum,
  };
}

/**
 * Uploads multiple files to object storage
 * @param {object} request - The Fastify request object
 * @param {string} containerName - The container name
 * @param {object} options - Additional options
 * @returns {Promise<Array<object>>} - Array of upload results
 */
async function uploadMultipleFiles(request, containerName, options = {}) {
  const results = [];
  const parts = request.parts();

  for await (const part of parts) {
    if (part.file) {
      try {
        const result = await uploadSingleFile(part, containerName, options);
        results.push(result);
      } catch (error) {
        // Add the filename to the error for better debugging
        error.filename = part.filename;
        throw error;
      }
    }
  }

  return results;
}

/**
 * Creates a container name based on organization ID
 * @param {number|string} organizationId - The organization ID
 * @returns {string} - Container name
 */
function getContainerName(organizationId) {
  return `${organizationId}-bucket`;
}

/**
 * Deletes a file from object storage
 * @param {string} containerName - The container name
 * @param {string} blobName - The blob name to delete
 * @returns {Promise<boolean>} - Whether deletion was successful
 */
async function deleteFile(containerName, blobName) {
  try {
    await getClient().send(new DeleteObjectCommand({ Bucket: getBucket(), Key: objectKey(containerName, blobName) }));
    return true;
  } catch (error) {
    console.error("Error deleting file:", error);
    return false;
  }
}

/**
 * Generates a secure, time-limited presigned URL for reading a file.
 * @param {string} containerName - The container name
 * @param {string} blobName - The blob name to access
 * @param {number} expiryMinutes - Minutes until the URL expires (default: 60)
 * @returns {Promise<string>} - The secure access URL
 */
async function getFileAccessUrl(containerName, blobName, expiryMinutes = 60) {
  try {
    if (!blobName) {
      throw new Error("Blob name is required");
    }

    const Bucket = getBucket();
    const Key = objectKey(containerName, blobName);

    try {
      await getClient().send(new HeadObjectCommand({ Bucket, Key }));
    } catch (error) {
      if (!isNotFound(error)) throw error;
      console.error(`File not found: ${blobName} in ${Bucket}/${containerName}`);
      throw new Error(`File not found: ${blobName}`);
    }

    return await getSignedUrl(getClient(), new GetObjectCommand({ Bucket, Key }), {
      expiresIn: expiryMinutes * 60,
    });
  } catch (error) {
    console.error("Error generating file access URL:", error);
    throw error;
  }
}

/**
 * Generates a short-lived presigned URL that allows the browser to PUT a file
 * directly to object storage — without routing through the Node server.
 *
 * Flow:
 *   1. Frontend calls POST /jobs/:jobId/candidates/resume/presign
 *   2. Backend returns { uploadUrl, blobName, expiresAt }
 *   3. Frontend PUTs the file directly to uploadUrl
 *   4. Frontend calls POST /jobs/:jobId/candidates/resume/confirm with { blobName, originalName, mimeType, size }
 *
 * The bucket needs a CORS rule allowing PUT from the app's origins.
 *
 * @param {string} containerName  - The org bucket (e.g. "42-bucket")
 * @param {string} originalFilename - Original file name from the browser
 * @param {number} expiryMinutes  - How long the URL stays valid (default: 15 min)
 * @returns {Promise<{uploadUrl: string, blobName: string, expiresAt: Date}>}
 */
async function generatePresignedUploadUrl(containerName, originalFilename, expiryMinutes = 15) {
  const safeFileName = sanitizeFileName(originalFilename);
  const blobName = generateUniqueFilename(safeFileName);
  const expiresOn = new Date(Date.now() + expiryMinutes * 60 * 1000);

  // Content-Type is deliberately not signed, so the browser can send whatever the file's type is.
  const uploadUrl = await getSignedUrl(
    getClient(),
    new PutObjectCommand({ Bucket: getBucket(), Key: objectKey(containerName, blobName) }),
    { expiresIn: expiryMinutes * 60 }
  );

  return { uploadUrl, blobName, expiresAt: expiresOn };
}

/**
 * Verifies an object uploaded via a presigned URL actually exists
 * and returns its properties (size, content-type).
 * Throws if the object is not found.
 *
 * @param {string} containerName
 * @param {string} blobName
 * @returns {Promise<{size: number, contentType: string}>}
 */
async function verifyUploadedBlob(containerName, blobName) {
  const props = await getClient().send(
    new HeadObjectCommand({ Bucket: getBucket(), Key: objectKey(containerName, blobName) }) // throws 404 if missing
  );

  return {
    size: props.ContentLength ?? 0,
    contentType: props.ContentType ?? 'application/octet-stream',
  };
}

/**
 * Calculate MD5 checksum for file content
 * @param {Buffer} buffer - The file content as a buffer
 * @returns {Buffer} - MD5 checksum as a Buffer
 */
/**
 * Calculate a checksum (MD5 hash) of a buffer
 * @param {Buffer} buffer - The buffer to hash
 * @returns {string} - The MD5 hash as a hex string
 */
export function calculateChecksum(buffer) {
  return crypto.createHash("md5").update(buffer).digest("hex");
}

export {
  uploadSingleFile,
  uploadMultipleFiles,
  getContainerName,
  deleteFile,
  sanitizeFileName,
  validateFileType,
  getFileAccessUrl,
  generatePresignedUploadUrl,
  verifyUploadedBlob,
};
