# ==========================================
# TradeConnect Backend Dockerfile
# Multi-stage production build for Node.js / TypeScript
# ==========================================

# 1. Build Stage
FROM node:22-alpine AS builder

WORKDIR /app

# Copy dependency definition files
COPY package*.json ./

# Install all dependencies (including devDependencies for TypeScript compilation)
RUN npm ci

# Copy source code and configuration files
COPY tsconfig.json ./
COPY src/ ./src/

# Compile TypeScript to JavaScript in dist/
RUN npm run build

# Prune devDependencies to keep only production packages
RUN npm prune --production

# ==========================================
# 2. Production Runtime Stage
# ==========================================
FROM node:22-alpine AS runner

WORKDIR /app

# Set production environment
ENV NODE_ENV=production
ENV PORT=5000

# Security: Run as non-root user
USER node

# Copy production node_modules from builder
COPY --chown=node:node --from=builder /app/node_modules ./node_modules
COPY --chown=node:node --from=builder /app/package*.json ./
COPY --chown=node:node --from=builder /app/dist ./dist

# Expose backend port
EXPOSE 5000

# Start server
CMD ["node", "dist/index.js"]
