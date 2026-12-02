/**
 * Run: node --test services/integration/uploadService.test.js
 */
import { test, before, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { S3Client } from '@aws-sdk/client-s3';

process.env.SPACES_ENDPOINT = 'https://nyc3.digitaloceanspaces.com';
process.env.SPACES_REGION = 'nyc3';
process.env.SPACES_KEY = 'TESTKEY';
process.env.SPACES_SECRET = 'testsecret';
process.env.SPACES_BUCKET = 'test-bucket';

const svc = await import('./uploadService.js');

// A real S3Client (so presigning works offline) whose network calls are intercepted.
class FakeS3 extends S3Client {
  constructor() {
    super({ endpoint: process.env.SPACES_ENDPOINT, region: 'nyc3', credentials: { accessKeyId: 'TESTKEY', secretAccessKey: 'testsecret' } });
    this.sent = [];
    this.headResult = { ContentLength: 12, ContentType: 'application/pdf' };
  }
  async send(command) {
    this.sent.push(command);
    const name = command.constructor.name;
    if (name === 'HeadObjectCommand') {
      if (this.headResult === 'missing') { const e = new Error('nf'); e.name = 'NotFound'; e.$metadata = { httpStatusCode: 404 }; throw e; }
      return this.headResult;
    }
    return {};
  }
}

let fake;
beforeEach(() => { fake = new FakeS3(); svc.__setStorageClientForTests(fake); });

const pdfFile = (bytes = Buffer.from('%PDF-1.4 hello')) => ({ filename: 'My Resume.pdf', mimetype: 'application/pdf', toBuffer: async () => bytes });

test('uploads under <container>/<unique name> in the configured bucket and returns the checksum', async () => {
  const result = await svc.uploadSingleFile(pdfFile(), '42-bucket');
  const put = fake.sent[0];
  assert.equal(put.constructor.name, 'PutObjectCommand');
  assert.equal(put.input.Bucket, 'test-bucket');
  assert.match(put.input.Key, /^42-bucket\/My_Resume-\d+-[0-9a-f]{16}\.pdf$/);
  assert.equal(put.input.Key, `42-bucket/${result.filename}`);
  assert.equal(put.input.ContentType, 'application/pdf');
  assert.equal(result.checksum, svc.calculateChecksum(Buffer.from('%PDF-1.4 hello')));
  assert.equal(result.size, 14);
});

test('rejects disallowed types, empty files and oversized files before touching storage', async () => {
  await assert.rejects(svc.uploadSingleFile({ filename: 'x.exe', mimetype: 'application/pdf', toBuffer: async () => Buffer.from('a') }, 'c'), /File type not allowed/);
  await assert.rejects(svc.uploadSingleFile(pdfFile(Buffer.alloc(0)), 'c'), /empty/);
  await assert.rejects(svc.uploadSingleFile(pdfFile(Buffer.alloc(2 * 1024 * 1024)), 'c', { maxSizeInMB: 1 }), /exceeds 1MB/);
  assert.equal(fake.sent.length, 0);
});

test('read URL is a presigned GET for the right key and expiry', async () => {
  const url = new URL(await svc.getFileAccessUrl('42-bucket', 'resume.pdf', 30));
  assert.equal(url.hostname, 'test-bucket.nyc3.digitaloceanspaces.com');
  assert.equal(url.pathname, '/42-bucket/resume.pdf');
  assert.equal(url.searchParams.get('X-Amz-Expires'), '1800');
  assert.ok(url.searchParams.get('X-Amz-Signature'));
  assert.ok(!/testsecret/.test(url.toString()));
});

test('a file missing from Spaces is "not found"', async () => {
  fake.headResult = 'missing';
  await assert.rejects(svc.getFileAccessUrl('42-bucket', 'old.pdf'), /File not found: old\.pdf/);
});

test('browser upload URL is a presigned PUT that leaves Content-Type unsigned', async () => {
  const { uploadUrl, blobName, expiresAt } = await svc.generatePresignedUploadUrl('42-bucket', 'CV (final).docx', 10);
  const url = new URL(uploadUrl);
  assert.equal(url.pathname, `/42-bucket/${blobName}`);
  assert.equal(url.searchParams.get('X-Amz-Expires'), '600');
  assert.ok(!/content-type/i.test(url.searchParams.get('X-Amz-SignedHeaders')));
  assert.ok(expiresAt > new Date());
  assert.match(blobName, /^CV__final_-\d+-[0-9a-f]{16}\.docx$/);
});

test('verifyUploadedBlob returns size and type, and throws when missing', async () => {
  assert.deepEqual(await svc.verifyUploadedBlob('42-bucket', 'a.pdf'), { size: 12, contentType: 'application/pdf' });
  fake.headResult = 'missing';
  await assert.rejects(svc.verifyUploadedBlob('42-bucket', 'a.pdf'));
});

test('deleteFile removes the prefixed key and reports success', async () => {
  assert.equal(await svc.deleteFile('42-bucket', 'a.pdf'), true);
  assert.equal(fake.sent[0].input.Key, '42-bucket/a.pdf');
});
