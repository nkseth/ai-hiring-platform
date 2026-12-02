// TODO API Routes for Dashboard
// Provides functionality for users to manage their personal task lists within the dashboard
// All todo items are scoped to the individual user

// JSON Schemas for request/response validation
const todoItemSchema = {
  type: "object",
  properties: {
    id: { type: "string" },
    title: { type: "string" },
    description: { type: ["string", "null"] },
    completed: { type: "boolean" },
    priority: { type: "string", enum: ["LOW", "MEDIUM", "HIGH"] },
    dueDate: { type: ["string", "null"] },
    createdAt: { type: "string" },
    updatedAt: { type: "string" },
    timezone: { type: "string" },
  },
};

const todoListResponseSchema = {
  type: "object",
  properties: {
    data: {
      type: "array",
      items: todoItemSchema,
    },
    totalCount: { type: "number" },
  },
};

const createTodoSchema = {
  body: {
    type: "object",
    required: ["title"],
    properties: {
      title: { type: "string", minLength: 1, maxLength: 255 },
      description: { type: ["string", "null"], maxLength: 1000 },
      priority: { type: "string", enum: ["LOW", "MEDIUM", "HIGH"], default: "MEDIUM" },
      dueDate: { type: ["string", "null"] }, // Removed format validation
    },
  },
  response: {
    201: todoItemSchema,
    400: {
      type: "object",
      properties: {
        error: { type: "boolean" },
        message: { type: "string" },
        code: { type: "string" },
        details: { type: "object" },
      },
    },
  },
};

const getTodosSchema = {
  querystring: {
    type: "object",
    properties: {
      limit: { type: "number", default: 100 },
      completed: { type: "boolean" },
    },
  },
  response: {
    200: todoListResponseSchema,
    400: {
      type: "object",
      properties: {
        error: { type: "boolean" },
        message: { type: "string" },
        code: { type: "string" },
      },
    },
  },
};

const updateTodoSchema = {
  params: {
    type: "object",
    required: ["id"],
    properties: {
      id: { type: "string" },
    },
  },
  body: {
    type: "object",
    properties: {
      title: { type: "string", minLength: 1, maxLength: 255 },
      description: { type: ["string", "null"], maxLength: 1000 },
      completed: { type: "boolean" },
      // Removed priority and dueDate from update schema
    },
  },
  response: {
    200: todoItemSchema,
    404: {
      type: "object",
      properties: {
        error: { type: "boolean" },
        message: { type: "string" },
        code: { type: "string" },
      },
    },
  },
};

const deleteTodoSchema = {
  params: {
    type: "object",
    required: ["id"],
    properties: {
      id: { type: "string" },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        success: { type: "boolean" },
        message: { type: "string" },
      },
    },
    404: {
      type: "object",
      properties: {
        error: { type: "boolean" },
        message: { type: "string" },
        code: { type: "string" },
      },
    },
  },
};

// Logging utility for TODO endpoints
function logTodoRequest(request, endpoint) {
  const user = request.user
    ? `userId=${request.user.id}`
    : "anonymous";
  console.info(
    `[TODO REQUEST] ${endpoint} | ${user} | ${new Date().toISOString()}`
  );
}

function logTodoResponse(endpoint, status, extra = "") {
  console.info(
    `[TODO RESPONSE] ${endpoint} | status=${status} | ${extra} | ${new Date().toISOString()}`
  );
}

// Helper function to format todo item for response
function formatTodoItem(todo, userTimezone = "UTC") {
  return {
    id: todo.id,
    title: todo.title,
    description: todo.description,
    completed: todo.completed,
    priority: todo.priority,
    dueDate: todo.dueDate?.toISOString() || null,
    createdAt: todo.createdAt.toISOString(),
    updatedAt: todo.updatedAt.toISOString(),
    timezone: userTimezone,
  };
}

// Helper function to validate input and sanitize
function validateAndSanitizeTodoInput(data, isUpdate = false) {
  const errors = {};
  
  if (data.title !== undefined) {
    if (typeof data.title !== 'string' || data.title.trim().length === 0) {
      errors.title = "Title is required and cannot be empty";
    } else if (data.title.length > 255) {
      errors.title = "Title cannot exceed 255 characters";
    }
    data.title = data.title.trim();
  }
  
  if (data.description !== undefined && data.description !== null) {
    if (typeof data.description !== 'string') {
      errors.description = "Description must be a string";
    } else if (data.description.length > 1000) {
      errors.description = "Description cannot exceed 1000 characters";
    }
    data.description = data.description.trim() || null;
  }
  
  // Only validate priority and dueDate for creation, not for updates
  if (!isUpdate) {
    if (data.priority !== undefined) {
      if (!['LOW', 'MEDIUM', 'HIGH'].includes(data.priority)) {
        errors.priority = "Priority must be one of: LOW, MEDIUM, HIGH";
      }
    }
    
    // Validate due date with more flexible parsing
    if (data.dueDate !== undefined && data.dueDate !== null && data.dueDate !== "") {
      try {
        // Handle various date formats
        const dateValue = new Date(data.dueDate);
        if (isNaN(dateValue.getTime())) {
          errors.dueDate = "Due date must be a valid date string (e.g., '2025-09-20', '2025-09-20T10:00:00Z')";
        } else {
          data.dueDate = dateValue;
        }
      } catch (e) {
        errors.dueDate = "Due date must be a valid date string (e.g., '2025-09-20', '2025-09-20T10:00:00Z')";
      }
    } else if (data.dueDate === "") {
      // Convert empty string to null
      data.dueDate = null;
    }
  } else {
    // For updates, remove priority and dueDate from the data if they exist
    delete data.priority;
    delete data.dueDate;
  }
  
  return { data, errors, isValid: Object.keys(errors).length === 0 };
}

async function todoRoutes(fastify, options) {
  // Get All Todos
  fastify.get(
    "/",
    {
      schema: getTodosSchema,
      preValidation: [
        fastify.authenticate,
      ],
    },
    async (request, reply) => {
      logTodoRequest(request, "GET /todo");
      
      try {
        const { limit = 100, completed } = request.query;
        const userId = request.user.id;
        
        // Build where clause
        const whereClause = {
          userId: userId,
          deletedAt: null,
        };
        
        // Add completion filter if provided
        if (completed !== undefined) {
          whereClause.completed = completed;
        }
        
        // Get todos with default sorting (incomplete first, then by priority, due date, created date)
        const todos = await fastify.prisma.todo.findMany({
          where: whereClause,
          orderBy: [
            { completed: 'asc' }, // Incomplete todos first
            { priority: 'desc' }, // HIGH -> MEDIUM -> LOW
            { dueDate: 'asc' }, // Earliest due date first (nulls last)
            { createdAt: 'desc' }, // Newest first
          ],
          take: parseInt(limit),
        });
        
        // Get user's timezone (if available in the future)
        const userTimezone = "UTC"; // TODO: Get from user preferences
        
        // Format todos for response
        const formattedTodos = todos.map(todo => formatTodoItem(todo, userTimezone));
        
        logTodoResponse("GET /todo", 200, `count=${todos.length}, userId=${userId}`);
        return reply.send({
          data: formattedTodos,
          totalCount: formattedTodos.length,
        });
        
      } catch (error) {
        fastify.log.error("Error fetching todos:", error);
        logTodoResponse("GET /todo", 500, error.message);
        return reply.status(500).send({
          error: true,
          message: "Failed to fetch todos",
          code: "FETCH_ERROR",
        });
      }
    }
  );

  // Create Todo
  fastify.post(
    "/",
    {
      schema: createTodoSchema,
      preValidation: [
        fastify.authenticate,
      ],
    },
    async (request, reply) => {
      logTodoRequest(request, "POST /todo");
      
      try {
        const userId = request.user.id;
        
        // Validate and sanitize input
        const { data: todoData, errors, isValid } = validateAndSanitizeTodoInput(request.body);
        
        if (!isValid) {
          logTodoResponse("POST /todo", 400, "Validation failed");
          return reply.status(400).send({
            error: true,
            message: "Validation failed",
            code: "VALIDATION_ERROR",
            details: errors,
          });
        }
        
        // Get user's timezone (default to UTC for now)
        const userTimezone = "UTC"; // TODO: Get from user preferences
        
        // Create todo
        const newTodo = await fastify.prisma.todo.create({
          data: {
            userId: userId,
            title: todoData.title,
            description: todoData.description || null,
            priority: todoData.priority || "MEDIUM",
            dueDate: todoData.dueDate || null,
            userTimezone: userTimezone,
          },
        });
        
        const formattedTodo = formatTodoItem(newTodo, userTimezone);
        
        logTodoResponse("POST /todo", 201, `todoId=${newTodo.id}, userId=${userId}`);
        return reply.status(201).send(formattedTodo);
        
      } catch (error) {
        fastify.log.error("Error creating todo:", error);
        logTodoResponse("POST /todo", 500, error.message);
        return reply.status(500).send({
          error: true,
          message: "Failed to create todo",
          code: "CREATE_ERROR",
        });
      }
    }
  );

  // Update Todo
  fastify.put(
    "/:id",
    {
      schema: updateTodoSchema,
      preValidation: [
        fastify.authenticate,
      ],
    },
    async (request, reply) => {
      logTodoRequest(request, `PUT /todo/${request.params.id}`);
      
      try {
        const { id } = request.params;
        const userId = request.user.id;
        
        // Validate and sanitize input for update
        const { data: updateData, errors, isValid } = validateAndSanitizeTodoInput(request.body, true);
        
        if (!isValid) {
          logTodoResponse(`PUT /todo/${id}`, 400, "Validation failed");
          return reply.status(400).send({
            error: true,
            message: "Validation failed",
            code: "VALIDATION_ERROR",
            details: errors,
          });
        }
        
        // Check if todo exists and belongs to user
        const existingTodo = await fastify.prisma.todo.findFirst({
          where: {
            id: id,
            userId: userId,
            deletedAt: null,
          },
        });
        
        if (!existingTodo) {
          logTodoResponse(`PUT /todo/${id}`, 404, "Todo not found");
          return reply.status(404).send({
            error: true,
            message: "Todo not found",
            code: "NOT_FOUND",
          });
        }
        
        // Update todo with only provided fields
        const updatedTodo = await fastify.prisma.todo.update({
          where: { id: id },
          data: {
            ...updateData,
            updatedAt: new Date(),
          },
        });
        
        const userTimezone = existingTodo.userTimezone || "UTC";
        const formattedTodo = formatTodoItem(updatedTodo, userTimezone);
        
        logTodoResponse(`PUT /todo/${id}`, 200, `todoId=${id},`);
        return reply.send(formattedTodo);
        
      } catch (error) {
        fastify.log.error("Error updating todo:", error);
        logTodoResponse(`PUT /todo/${request.params.id}`, 500, error.message);
        return reply.status(500).send({
          error: true,
          message: "Failed to update todo",
          code: "UPDATE_ERROR",
        });
      }
    }
  );

  // Delete Todo
  fastify.delete(
    "/:id",
    {
      schema: deleteTodoSchema,
      preValidation: [
        fastify.authenticate,
      ],
    },
    async (request, reply) => {
      logTodoRequest(request, `DELETE /todo/${request.params.id}`);
      
      try {
        const { id } = request.params;
        const userId = request.user.id;
        
        // Check if todo exists and belongs to user
        const existingTodo = await fastify.prisma.todo.findFirst({
          where: {
            id: id,
            userId: userId,
            deletedAt: null,
          },
        });
        
        if (!existingTodo) {
          logTodoResponse(`DELETE /todo/${id}`, 404, "Todo not found");
          return reply.status(404).send({
            error: true,
            message: "Todo not found",
            code: "NOT_FOUND",
          });
        }
        
        // Soft delete the todo
        await fastify.prisma.todo.update({
          where: { id: id },
          data: {
            deletedAt: new Date(),
          },
        });
        
        logTodoResponse(`DELETE /todo/${id}`, 200, `todoId=${id}, userId=${userId}`);
        return reply.send({
          success: true,
          message: "Todo deleted successfully",
        });
        
      } catch (error) {
        fastify.log.error("Error deleting todo:", error);
        logTodoResponse(`DELETE /todo/${request.params.id}`, 500, error.message);
        return reply.status(500).send({
          error: true,
          message: "Failed to delete todo",
          code: "DELETE_ERROR",
        });
      }
    }
  );
}

export default todoRoutes;
