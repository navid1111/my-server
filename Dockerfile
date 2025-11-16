# Use Node.js LTS version
FROM node:18-alpine

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy source code
COPY dist/ ./dist/
COPY .env* ./

# Expose the HTTP server port (if needed)
EXPOSE 8080

# Default command runs the HTTP server
# For stdio mode, override with: docker run my-mcp-server node dist/stdio-server.js
CMD ["node", "dist/server.js"]