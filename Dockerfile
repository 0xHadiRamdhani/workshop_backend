# Use official Bun runtime as base image
FROM oven/bun:1-alpine

# Set working directory
WORKDIR /app

# Install system dependencies
RUN apk add --no-cache \
    curl \
    ca-certificates \
    && rm -rf /var/cache/apk/*

# Create non-root user for security
RUN addgroup -g 1001 -S nodejs && \
    adduser -S elysia -u 1001 -G nodejs

# Copy package files
COPY package.json bun.lock ./

# Install dependencies
RUN bun install --production

# Copy application code
COPY . .

# Create data directory for SQLite database
RUN mkdir -p /app/data && \
    chown -R elysia:nodejs /app

# Switch to non-root user
USER elysia

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:3000/health || exit 1

# Run database migrations and start application
CMD ["sh", "-c", "bun run db:migrate && bun start"]

# Labels for metadata
LABEL maintainer="your-email@example.com"
LABEL version="1.0.0"
LABEL description="Workshop Management API - ElysiaJS Backend"