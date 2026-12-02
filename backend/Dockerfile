# Use Node 22 Alpine for a lightweight, modern base
FROM node:22-alpine AS base

# Set the working directory inside the container
WORKDIR /src

# Copy dependency manifests and workspace config first to leverage Docker cache
# We include pnpm-workspace.yaml as pnpm 11 requires it for resolution
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml* ./

# Install dependencies
RUN \
  if [ -f yarn.lock ]; then \
    yarn install; \
  elif [ -f package-lock.json ]; then \
    npm install; \
  elif [ -f pnpm-lock.yaml ]; then \
    corepack enable pnpm && \
    corepack prepare pnpm@11.0.9 --activate && \
    pnpm install --no-frozen-lockfile --dangerously-allow-all-builds; \
  else \
    echo "Lockfile not found." && exit 1; \
  fi

# Copy the rest of the application code
COPY . .

# Copy the .env file (Note: In production, consider using docker-compose env_file or secrets)
COPY .env .env

# Expose the port from your docker-compose config
EXPOSE 4000

# Use pnpm to run the start script for better performance/consistency
CMD [ "pnpm", "start" ]
