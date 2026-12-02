# Use Node 22 Alpine for a lightweight, modern base
FROM node:22-alpine

# Set the working directory
WORKDIR /usr/src/app

# Copy dependency manifests and workspace config first to leverage Docker cache
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml* ./

# Install dependencies with build script approval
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

# Define the command to run the worker
# Using pnpm instead of npm to stay consistent with your environment
CMD [ "pnpm", "run", "worker" ]
