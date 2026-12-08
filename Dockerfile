# Development image: Vite dev server with hot reload
FROM node:22-slim

WORKDIR /app

# Install dependencies first so Docker caches this layer
COPY package.json package-lock.json ./
RUN npm ci

# Copy the rest of the source (overridden by the bind mount in compose)
COPY . .

EXPOSE 5173

# --host 0.0.0.0 makes Vite reachable from outside the container
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0", "--port", "5173"]
