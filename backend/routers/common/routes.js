import fastifyMultipart from "@fastify/multipart";
import {
  getFileAccessUrl,
  uploadMultipleFiles,
  uploadSingleFile,
} from "../../services/integration/uploadService.js";
import {
  citiesSchema,
  countriesSchema,
  fileAccessSchema,
  adminFileAccessSchema,
  statesSchema,
  uploadFileSchema,
  uploadMultipleFilesSchema,
} from "./schema.js";
import { cacheService } from "../../services/cache/cacheService.js";

const CACHE_TTL_SECONDS = 24 * 60 * 60; // 24 hours for geographical data
const REDIS_KEY_PREFIX = "geo_api:";
const MAX_RETRIES = 3;
const TIMEOUT_MS = 10000;

// Helper functions for data filtering and pagination
function filterData(data, searchTerm) {
  if (!searchTerm) return data;
  
  const search = searchTerm.toLowerCase().trim();
  return data.filter(item => {
    // More efficient search using early returns
    if (item.name?.toLowerCase().includes(search)) return true;
    if (item.iso2?.toLowerCase().includes(search)) return true;
    if (item.iso3?.toLowerCase().includes(search)) return true;
    return false;
  });
}

function paginateData(data, offset = 0, limit = 100) {
  const start = Math.max(0, offset);
  const end = start + Math.max(1, Math.min(limit, 1000));
  
  return {
    data: data.slice(start, end),
    totalCount: data.length,
    count: Math.min(limit, data.length - start),
    hasMore: end < data.length,
  };
}



// Performance monitoring
function createPerformanceTimer() {
  const start = Date.now();
  return {
    end: () => Date.now() - start,
  };
}

// Fetches a geo-api URL through the shared cache service (cache-aside, 24h TTL),
// retrying transient failures with exponential backoff.
async function fetchGeoData(url, maxRetries = MAX_RETRIES) {
  if (
    !process.env.COUNTRY_API_KEY ||
    process.env.COUNTRY_API_KEY === "YOUR_API_KEY_HERE"
  ) {
    throw new Error(
      "COUNTRY_API_KEY environment variable is missing or invalid"
    );
  }

  const cacheKey = `${REDIS_KEY_PREFIX}${url.replace(/[^a-zA-Z0-9]/g, "_")}`;

  return cacheService.get(cacheKey, async () => {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

        const response = await fetch(url, {
          method: "GET",
          headers: {
            "X-CSCAPI-KEY": process.env.COUNTRY_API_KEY,
            Accept: "application/json",
            "User-Agent": "HireFlow-Backend/1.0",
          },
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        return await response.json();
      } catch (error) {
        console.error(
          `API call attempt ${attempt}/${maxRetries} failed for ${url}:`,
          error.message
        );

        if (attempt === maxRetries) {
          if (error.name === "AbortError") {
            throw new Error("Request timeout - API took too long to respond");
          }
          throw error;
        }

        const delay = Math.pow(2, attempt) * 1000 + Math.random() * 1000;
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }, CACHE_TTL_SECONDS);
}

async function commonRoutes(fastify, opts) {
  fastify.register(fastifyMultipart, {
    limits: {
      fileSize: 10000000, // 10MB
    },
  });

  fastify.post(
    "/upload-file",
    {
      preValidation: [fastify.authenticate],
      schema: uploadFileSchema,
    },
    async (request, reply) => {
      console.log(
        "Registering /upload-file with schema:",
        JSON.stringify(uploadFileSchema, null, 2)
      );
      logApiRequest(request, "/upload-file");
      const containerName = request.user.organizationId + "-bucket";
      const file = await request.file();
      // Stricter file validation
      const allowedTypes = [
        "application/pdf",
        "image/jpeg",
        "image/png",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      ];
      if (!allowedTypes.includes(file.mimetype)) {
        logApiResponse("/upload-file", 400, "Invalid file type");
        return reply
          .status(400)
          .send({ success: false, error: "Invalid file type" });
      }
      if (file.file.length > 10 * 1024 * 1024) {
        logApiResponse("/upload-file", 400, "File too large");
        return reply
          .status(400)
          .send({ success: false, error: "File too large (max 10 MB)" });
      }
      // Sanitize file name
      const safeName = file.filename.replace(/[^a-zA-Z0-9._-]/g, "_");
      // Call uploadSingleFile with safeName
      const response = await uploadSingleFile(
        { ...file, filename: safeName },
        containerName
      );
      logApiResponse("/upload-file", 200, safeName);
      return response;
    }
  );

  // New endpoint for multiple file uploads
  fastify.post(
    "/upload-multiple-files",
    {
      preValidation: [fastify.authenticate],
      schema: uploadMultipleFilesSchema,
    },
    async (request, reply) => {
      console.log(
        "Registering /upload-multiple-files with schema:",
        JSON.stringify(uploadMultipleFilesSchema, null, 2)
      );
      logApiRequest(request, "/upload-multiple-files");
      try {
        const containerName = request.user.organizationId + "-bucket";
        const results = await uploadMultipleFiles(request, containerName, {
          maxSizeInMB: 10,
          allowedExtensions: ["pdf", "jpg", "jpeg", "png", "docx"],
        });
        logApiResponse(
          "/upload-multiple-files",
          200,
          `count=${results.length}`
        );
        return {
          success: true,
          message: `Successfully uploaded ${results.length} files`,
          files: results,
        };
      } catch (error) {
        console.error("Multiple file upload error:", error);
        logApiResponse("/upload-multiple-files", 400, error.message);
        return reply.status(400).send({
          success: false,
          error: error.message,
          filename: error.filename,
        });
      }
    }
  );

  fastify.get(
    "/file-access",
    {
      // Add authentication middleware if not already global
      preValidation: [fastify.authenticate, fastify.checkOrganizationMembership],
      schema: fileAccessSchema,
    },
    async (request, reply) => {
      console.log(
        "Registering /file-access with schema:",
        JSON.stringify(fileAccessSchema, null, 2)
      );
      const fileName = request.query["file-name"];
      if (!fileName) {
       
        return reply
          .status(400)
          .send({ error: "file-name query parameter is required" });
      }
      try {
        const containerName = request.user.currentOrganizationId + "-bucket";
        const url = await getFileAccessUrl(containerName, fileName);
        
        return { url };
      } catch (error) {
        console.error("File access error:", error);
       
        return reply
          .status(500)
          .send({ error: "Failed to generate file access URL" });
      }
    }
  );

  // Admin-only file access endpoint for any organization
  fastify.get(
    "/admin/file-access",
    {
      preValidation: [fastify.authenticate, fastify.checkAdmin],
      schema: adminFileAccessSchema,
    },
    async (request, reply) => {
      console.log(
        "Registering /admin/file-access with schema:",
        JSON.stringify(adminFileAccessSchema, null, 2)
      );


      const fileName = request.query["file-name"];
      const organizationId = request.query["organization-id"];

      if (!fileName) {
        return reply
          .status(400)
          .send({ error: "file-name query parameter is required" });
      }

      if (!organizationId) {
        return reply
          .status(400)
          .send({ error: "organization-id query parameter is required" });
      }

      try {
        // Validate organization ID format (assuming it's a UUID or number)
        if (
          !organizationId.match(/^[0-9a-fA-F-]+$/) &&
          !organizationId.match(/^\d+$/)
        ) {
      
          return reply
            .status(400)
            .send({ error: "Invalid organization-id format" });
        }

        const containerName = organizationId + "-bucket";
        const url = await getFileAccessUrl(containerName, fileName);

        return {
          url,
          organizationId,
          fileName,
        };
      } catch (error) {
        console.error("Admin file access error:", error);
      

        // More specific error handling
        if (
          error.message.includes("ContainerNotFound") ||
          error.message.includes("container")
        ) {
          return reply
            .status(404)
            .send({
              error: `Organization bucket not found for ID: ${organizationId}`,
            });
        }

        if (
          error.message.includes("BlobNotFound") ||
          error.message.includes("blob")
        ) {
          return reply
            .status(404)
            .send({
              error: `File '${fileName}' not found in organization ${organizationId}`,
            });
        }

        return reply
          .status(500)
          .send({ error: "Failed to generate file access URL" });
      }
    }
  );

  // Countries API Route
  fastify.get(
    "/countries",
    async (request, reply) => {
      const timer = createPerformanceTimer();
      
      try {
        const { search, limit = 250, offset = 0 } = request.query || {};
        
        // Fetch all countries (cached)
        let countries = await fetchGeoData(
          "https://api.countrystatecity.in/v1/countries"
        );

        // Apply filtering if search term provided
        if (search) {
          countries = filterData(countries, search);
        }

        // Apply pagination
        const paginatedResult = paginateData(countries, offset, limit);
        
        const performanceMs = timer.end();
        
        return {
          success: true,
          message: search 
            ? `Countries matching "${search}" fetched successfully`
            : "Countries fetched successfully",
          data: paginatedResult.data,
          count: paginatedResult.count,
          totalCount: paginatedResult.totalCount,
          hasMore: paginatedResult.hasMore,
          _meta: {
            performance: `${performanceMs}ms`,
            cached: true,
          },
        };
      } catch (error) {
        const performanceMs = timer.end();
        console.error("Countries API error:", error.message);
        
        return reply.status(500).send({
          success: false,
          error: "Failed to fetch countries",
          message: error.message,
          _meta: {
            performance: `${performanceMs}ms`,
          },
        });
      }
    }
  );

  // States API Route
  fastify.get(
    "/countries/:countryCode/states",
    {
      schema: statesSchema,
    },
    async (request, reply) => {
      const timer = createPerformanceTimer();
      
      try {
        const { countryCode } = request.params;
        const { search, limit = 100, offset = 0 } = request.query || {};
        
        if (!countryCode || countryCode.length !== 2) {
          return reply.status(400).send({
            success: false,
            error: "Invalid country code. Please provide a valid 2-letter ISO country code.",
          });
        }
        
        let states = await fetchGeoData(
          `https://api.countrystatecity.in/v1/countries/${countryCode.toUpperCase()}/states`
        );

        // Apply filtering if search term provided
        if (search) {
          states = filterData(states, search);
        }

        // Apply pagination
        const paginatedResult = paginateData(states, offset, limit);
        
        const performanceMs = timer.end();
        
        return {
          success: true,
          message: search 
            ? `States for ${countryCode.toUpperCase()} matching "${search}" fetched successfully`
            : `States for ${countryCode.toUpperCase()} fetched successfully`,
          data: paginatedResult.data,
          count: paginatedResult.count,
          totalCount: paginatedResult.totalCount,
          hasMore: paginatedResult.hasMore,
          countryCode: countryCode.toUpperCase(),
          _meta: {
            performance: `${performanceMs}ms`,
            cached: true,
          },
        };
      } catch (error) {
        const performanceMs = timer.end();
        console.error("States API error:", error.message);
        
        if (error.message.includes("HTTP 404")) {
          return reply.status(404).send({
            success: false,
            error: "Country not found",
            message: "The specified country code does not exist",
            _meta: {
              performance: `${performanceMs}ms`,
            },
          });
        }
        return reply.status(500).send({
          success: false,
          error: "Failed to fetch states",
          message: error.message,
          _meta: {
            performance: `${performanceMs}ms`,
          },
        });
      }
    }
  );

  // Cities API Route
  fastify.get(
    "/countries/:countryCode/states/:stateCode/cities",
    {
      schema: citiesSchema,
    },
    async (request, reply) => {
      const timer = createPerformanceTimer();
      
      try {
        const { countryCode, stateCode } = request.params;
        const { search, limit = 500, offset = 0 } = request.query || {};
        
        if (!countryCode || countryCode.length !== 2) {
          return reply.status(400).send({
            success: false,
            error: "Invalid country code. Please provide a valid 2-letter ISO country code.",
          });
        }
        if (!stateCode) {
          return reply.status(400).send({
            success: false,
            error: "State code is required.",
          });
        }
        
        let cities = await fetchGeoData(
          `https://api.countrystatecity.in/v1/countries/${countryCode.toUpperCase()}/states/${stateCode}/cities`
        );

        // Apply filtering if search term provided
        if (search) {
          cities = filterData(cities, search);
        }

        // Apply pagination
        const paginatedResult = paginateData(cities, offset, limit);
        
        const performanceMs = timer.end();
        
        return {
          success: true,
          message: search 
            ? `Cities for ${stateCode}, ${countryCode.toUpperCase()} matching "${search}" fetched successfully`
            : `Cities for ${stateCode}, ${countryCode.toUpperCase()} fetched successfully`,
          data: paginatedResult.data,
          count: paginatedResult.count,
          totalCount: paginatedResult.totalCount,
          hasMore: paginatedResult.hasMore,
          countryCode: countryCode.toUpperCase(),
          stateCode: stateCode,
          _meta: {
            performance: `${performanceMs}ms`,
            cached: true,
          },
        };
      } catch (error) {
        const performanceMs = timer.end();
        console.error("Cities API error:", error.message);
        
        if (error.message.includes("HTTP 404")) {
          return reply.status(404).send({
            success: false,
            error: "Country or state not found",
            message: "The specified country code or state code does not exist",
            _meta: {
              performance: `${performanceMs}ms`,
            },
          });
        }
        return reply.status(500).send({
          success: false,
          error: "Failed to fetch cities",
          message: error.message,
          _meta: {
            performance: `${performanceMs}ms`,
          },
        });
      }
    }
  );
}

export default commonRoutes;
