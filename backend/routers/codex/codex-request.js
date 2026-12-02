import { configDotenv } from "dotenv";

export const makeCodexRequest = async (
  fastifyInstance,
  endpoint,
  org_id,
  userId = null,
  method = "GET",
  body = null,
  contentType = "json",
  prismaFallback = null
) => {
  configDotenv();

  const url = `${process.env.CODEX_URL}/${endpoint}`;
  console.log("Request URL:", url);

  // Use fastify.prisma if available, otherwise use prismaFallback for worker/auto-progression context
  const db = fastifyInstance?.prisma || prismaFallback;
  
  if (!db) {
    throw new Error('[CODEX] makeCodexRequest requires either fastifyInstance with prisma or prismaFallback parameter');
  }

  const organization = await db.organizations.findUnique({
    where: { id: org_id },
    select: {
      codexOrgId: true,
    },
  });
  console.log("Request details:", {
    org: org_id,
    codexid: organization.codexOrgId,
    user: userId,
    body: body,
    method: method,
    contentType: contentType,
  });

  const options = {
    method,
    headers: {
      "X-ORG-ID": organization.codexOrgId,
      "X-API-KEY": process.env.CODEX_API_KEY, // Use dotenv for API key
    },
  };

  if (userId !== null) {
    options.headers["X-USER-ID"] = userId;
  }

  if (body && (method === "POST" || method === "PUT" || method === "DELETE")) {
    if (contentType === "form") {
      // Handle form data - use fetch with FormData (native Web API)
      const formData = new FormData();

      console.log("Creating FormData with body:", body);

      // Add all body properties to form data
      Object.keys(body).forEach((key) => {
        let value = body[key];
        if (value !== undefined && value !== null) {
          if (typeof value === 'object') {
              value = JSON.stringify(value);
            } else {
              value = value.toString();
            }
          console.log(`Adding to form: ${key} = ${value}`);
          formData.append(key, value);
        }
      });

      options.body = formData;
    } else {
      // Handle JSON data (default behavior)
      options.headers["Content-Type"] = "application/json";
      options.body = JSON.stringify(body);
    }
  }

  try {
    console.log("Fetch options:", options);
    const response = await fetch(url, options);

    const responseText = await response.text();

    let data;
    try {
      data = JSON.parse(responseText);
    } catch (parseError) {
      console.error("JSON parse error:", parseError.message);
      return {
        status: false,
        error: `Invalid JSON response: ${responseText.substring(0, 200)}...`,
      };
    }

    if (!response.ok) {
      console.log("Request failed with data:", data);
      return {
        status: false,
        error:
          data.error ||
          data.message ||
          `HTTP ${response.status}: ${response.statusText || "Unknown error"}`,
        statusCode: response.status,
        responseData: data,
      };
    }

    console.log("Request successful, returning data:", data);
    return data;
  } catch (error) {
    console.error("Fetch error occurred:", error);
    return {
      status: false,
      error: `Network error: ${error.message}`,
      originalError: error,
    };
  }
};

export const makeCodexFileRequest = async (
  fastifyInstance,
  endpoint,
  org_id,
  userId = null,
  method = "GET",
  body = null,
  isDownload = false,
  contentType = null
) => {
  const url = `${process.env.CODEX_URL}/${endpoint}`;
  console.log("File Request URL:", url);

  const organization = await fastifyInstance.prisma.organizations.findUnique({
    where: { id: org_id },
    select: {
      codexOrgId: true,
    },
  });

  console.log("File Request details:", {
    org: org_id,
    codexid: organization.codexOrgId,
    user: userId,
    method: method,
    isDownload: isDownload,
    contentType: contentType,
  });

  const options = {
    method,
    headers: {
      "X-ORG-ID": organization.codexOrgId,
      "X-API-KEY": process.env.CODEX_API_KEY, // Use dotenv for API key
    },
  };

  if (userId !== null) {
    options.headers["X-USER-ID"] = userId;
  }

  // Handle request body
  if (body && (method === "POST" || method === "PUT")) {
    // For FormData, don't set Content-Type - let browser set it with boundary
    if (body instanceof FormData) {
      options.body = body;
    } else {
      // FIX 2: Always stringify JSON objects for POST/PUT requests
      if (contentType === "application/json" && typeof body === 'object') {
        options.headers["Content-Type"] = "application/json";
        options.body = JSON.stringify(body);
      } else if (contentType) {
        options.headers["Content-Type"] = contentType;
        options.body = body;
      } else {
        // Default to JSON for object bodies
        if (typeof body === 'object') {
          options.headers["Content-Type"] = "application/json";
          options.body = JSON.stringify(body);
        } else {
          options.body = body;
        }
      }
    }
  }

  try {
    console.log("File fetch options:", options);
    const response = await fetch(url, options);

    if (!response.ok) {
      const errorText = await response.text();
      let errorData;
      try {
        errorData = JSON.parse(errorText);
      } catch (parseError) {
        errorData = { error: errorText };
      }
      
      console.log("File request failed with data:", errorData);
      return {
        status: false,
        error:
          errorData.error ||
          errorData.message ||
          `HTTP ${response.status}: ${response.statusText || "Unknown error"}`,
        statusCode: response.status,
        responseData: errorData,
      };
    }

    // Handle file download
    if (isDownload) {
      const buffer = await response.arrayBuffer();
      const contentType = response.headers.get('content-type');
      const contentDisposition = response.headers.get('content-disposition');
      
      return {
        status: true,
        buffer: Buffer.from(buffer),
        contentType,
        contentDisposition,
        headers: {
          'content-type': contentType,
          'content-disposition': contentDisposition,
        }
      };
    }

    // Handle JSON response for uploads
    const responseText = await response.text();
    let data;
    
    // Check if response is JSON by looking at content-type header
    const contentType = response.headers.get('content-type');
    const isJsonResponse = contentType && contentType.includes('application/json');
    
    if (isJsonResponse) {
      try {
        data = JSON.parse(responseText);
      } catch (parseError) {
        console.error("JSON parse error:", parseError.message);
        return {
          status: false,
          error: `Invalid JSON response: ${responseText.substring(0, 200)}...`,
        };
      }
    } else {
      // For non-JSON responses (HTML, plain text, etc.), return as text
      data = {
        status: true,
        message: responseText,
        contentType: contentType
      };
    }

    console.log("File request successful, returning data:", data);
    return data;
  } catch (error) {
    console.error("File fetch error occurred:", error);
    return {
      status: false,
      error: `Network error: ${error.message}`,
      originalError: error,
    };
  }
};
