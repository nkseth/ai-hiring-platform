const fileAccessSchema = {
  querystring: {
    type: "object",
    properties: {
      "file-name": { type: "string" },
    },
    required: ["file-name"],
  },
  response: {
    200: {
      type: "object",
      properties: {
        url: { type: "string" },
      },
    },
  },
  description:
    "Get a secure, time-limited SAS URL for accessing a file if the user is authorized.",
  tags: ["files"],
  summary: "Get Secure File Access URL",
  security: [{ bearerAuth: [] }],
};

const adminFileAccessSchema = {
  querystring: {
    type: "object",
    properties: {
      "file-name": { type: "string" },
      "organization-id": { type: "string" },
    },
    required: ["file-name", "organization-id"],
  },
  response: {
    200: {
      type: "object",
      properties: {
        url: { type: "string" },
        organizationId: { type: "string" },
        fileName: { type: "string" },
      },
    },
    400: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
    403: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
    500: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
  },
  description:
    "Admin-only endpoint to get a secure, time-limited SAS URL for accessing any file from any organization.",
  tags: ["admin", "files"],
  summary: "Admin File Access URL",
  security: [{ bearerAuth: [] }],
};

const uploadFileSchema = {
  consumes: ["multipart/form-data"],
  response: {
    200: {
      type: "object",
      properties: {
        url: { type: "string" },
        filename: { type: "string" },
        originalName: { type: "string" },
        size: { type: "number" },
        contentType: { type: "string" },
        checksum: { type: "string" }
      },
    },
    400: {
      type: "object",
      properties: {
        success: { type: "boolean" },
        error: { type: "string" }
      }
    }
  },
  description:
    "Upload a file (max 10MB, allowed types: pdf, jpg, jpeg, png, docx) to Azure Blob Storage.",
  tags: ["files"],
  summary: "Upload File to Azure Blob Storage",
  security: [{ bearerAuth: [] }],
};

export const uploadMultipleFilesSchema = {
  description: "Upload multiple files to Azure Blob Storage",
  tags: ["files"],
  summary: "Upload multiple files",
  consumes: ["multipart/form-data"],
  security: [{ bearerAuth: [] }],
  response: {
    200: {
      type: "object",
      properties: {
        success: { type: "boolean" },
        message: { type: "string" },
        files: {
          type: "array",
          items: {
            type: "object",
            properties: {
              url: { type: "string" },
              filename: { type: "string" },
              originalName: { type: "string" },
              size: { type: "number" },
              contentType: { type: "string" },
              checksum: { type: "string" }
            },
          },
        },
      },
    },
    400: {
      type: "object",
      properties: {
        success: { type: "boolean" },
        error: { type: "string" },
        filename: { type: "string" },
      },
    },
  },
};

// Location API Schemas
export const countriesSchema = {
  querystring: {
    type: "object",
    properties: {
      search: {
        type: "string",
        description: "Search term to filter countries by name",
        minLength: 1,
        maxLength: 100,
      },
      limit: {
        type: "integer",
        description: "Maximum number of countries to return",
        minimum: 1,
        maximum: 500,
        default: 250,
      },
      offset: {
        type: "integer",
        description: "Number of countries to skip for pagination",
        minimum: 0,
        default: 0,
      },
    },
  },
  description:
    "Fetch all countries with their ISO codes and names. Optionally filter by search term",
  tags: ["location"],
  summary: "Get All Countries",
  security: [{ bearerAuth: [] }],
  response: {
    200: {
      type: "object",
      properties: {
        success: { type: "boolean" },
        message: { type: "string" },
        data: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "number" },
              name: { type: "string" },
              iso3: { type: "string" },
              iso2: { type: "string" },
              numeric_code: { type: "string" },
              phone_code: { type: "string" },
              capital: { type: "string" },
              currency: { type: "string" },
              currency_name: { type: "string" },
              currency_symbol: { type: "string" },
              tld: { type: "string" },
              native: { type: "string" },
              region: { type: "string" },
              subregion: { type: "string" },
              timezones: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    zoneName: { type: "string" },
                    gmtOffset: { type: "number" },
                    gmtOffsetName: { type: "string" },
                    abbreviation: { type: "string" },
                    tzName: { type: "string" },
                  },
                },
              },
              latitude: { type: "string" },
              longitude: { type: "string" },
              emoji: { type: "string" },
              emojiU: { type: "string" },
            },
          },
        },
        count: { type: "number" },
        totalCount: { type: "number" },
        hasMore: { type: "boolean" },
        _meta: {
          type: "object",
          properties: {
            performance: { type: "string" },
            cached: { type: "boolean" },
          },
        },
      },
    },
    429: {
      type: "object",
      properties: {
        success: { type: "boolean" },
        error: { type: "string" },
        message: { type: "string" },
      },
    },
    500: {
      type: "object",
      properties: {
        success: { type: "boolean" },
        error: { type: "string" },
        message: { type: "string" },
      },
    },
  },
};

export const statesSchema = {
  querystring: {
    type: "object",
    properties: {
      search: {
        type: "string",
        description: "Search term to filter states by name",
        minLength: 1,
        maxLength: 100,
      },
      limit: {
        type: "integer",
        description: "Maximum number of states to return",
        minimum: 1,
        maximum: 200,
        default: 100,
      },
      offset: {
        type: "integer",
        description: "Number of states to skip for pagination",
        minimum: 0,
        default: 0,
      },
    },
  },
  description:
    "Fetch all states for a specific country using ISO country code. Optionally filter by search term",
  tags: ["location"],
  summary: "Get States by Country",
  security: [{ bearerAuth: [] }],
  params: {
    type: "object",
    properties: {
      countryCode: {
        type: "string",
        description: "2-letter ISO country code (e.g., US, IN, CA)",
        pattern: "^[A-Z]{2}$",
      },
    },
    required: ["countryCode"],
  },
  response: {
    200: {
      type: "object",
      properties: {
        success: { type: "boolean" },
        message: { type: "string" },
        data: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "number" },
              name: { type: "string" },
              iso2: { type: "string" },
            },
          },
        },
        count: { type: "number" },
        totalCount: { type: "number" },
        hasMore: { type: "boolean" },
        countryCode: { type: "string" },
        _meta: {
          type: "object",
          properties: {
            performance: { type: "string" },
            cached: { type: "boolean" },
          },
        },
      },
    },
    400: {
      type: "object",
      properties: {
        success: { type: "boolean" },
        error: { type: "string" },
      },
    },
    404: {
      type: "object",
      properties: {
        success: { type: "boolean" },
        error: { type: "string" },
        message: { type: "string" },
        _meta: {
          type: "object",
          properties: {
            performance: { type: "string" },
          },
        },
      },
    },
    429: {
      type: "object",
      properties: {
        success: { type: "boolean" },
        error: { type: "string" },
        message: { type: "string" },
      },
    },
    500: {
      type: "object",
      properties: {
        success: { type: "boolean" },
        error: { type: "string" },
        message: { type: "string" },
      },
    },
  },
};

export const citiesSchema = {
  querystring: {
    type: "object",
    properties: {
      search: {
        type: "string",
        description: "Search term to filter cities by name",
        minLength: 1,
        maxLength: 100,
      },
      limit: {
        type: "integer",
        description: "Maximum number of cities to return",
        minimum: 1,
        maximum: 1000,
        default: 500,
      },
      offset: {
        type: "integer",
        description: "Number of cities to skip for pagination",
        minimum: 0,
        default: 0,
      },
    },
  },
  description:
    "Fetch all cities for a specific state in a country. Optionally filter by search term",
  tags: ["location"],
  summary: "Get Cities by Country and State",
  security: [{ bearerAuth: [] }],
  params: {
    type: "object",
    properties: {
      countryCode: {
        type: "string",
        description: "2-letter ISO country code (e.g., US, IN, CA)",
        pattern: "^[A-Z]{2}$",
      },
      stateCode: {
        type: "string",
        description:
          "State code (varies by country, e.g., CA for California, MP for Madhya Pradesh)",
      },
    },
    required: ["countryCode", "stateCode"],
  },
  response: {
    200: {
      type: "object",
      properties: {
        success: { type: "boolean" },
        message: { type: "string" },
        data: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "number" },
              name: { type: "string" },
              state_id: { type: "number" },
              state_code: { type: "string" },
              state_name: { type: "string" },
              country_id: { type: "number" },
              country_code: { type: "string" },
              country_name: { type: "string" },
              latitude: { type: "string" },
              longitude: { type: "string" },
              wikiDataId: { type: "string" },
            },
          },
        },
        count: { type: "number" },
        totalCount: { type: "number" },
        hasMore: { type: "boolean" },
        countryCode: { type: "string" },
        stateCode: { type: "string" },
        _meta: {
          type: "object",
          properties: {
            performance: { type: "string" },
            cached: { type: "boolean" },
          },
        },
      },
    },
    400: {
      type: "object",
      properties: {
        success: { type: "boolean" },
        error: { type: "string" },
      },
    },
    404: {
      type: "object",
      properties: {
        success: { type: "boolean" },
        error: { type: "string" },
        message: { type: "string" },
        _meta: {
          type: "object",
          properties: {
            performance: { type: "string" },
          },
        },
      },
    },
    429: {
      type: "object",
      properties: {
        success: { type: "boolean" },
        error: { type: "string" },
        message: { type: "string" },
      },
    },
    500: {
      type: "object",
      properties: {
        success: { type: "boolean" },
        error: { type: "string" },
        message: { type: "string" },
      },
    },
  },
};

export { fileAccessSchema, uploadFileSchema, adminFileAccessSchema };
