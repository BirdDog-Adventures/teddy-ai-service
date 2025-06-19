FROM node:23-alpine AS builder

WORKDIR /app

# Copy package.json and package-lock.json
COPY package*.json ./

# Copy pre-installed node_modules to avoid GitHub authentication
COPY node_modules/@birddog-adventures ./node_modules/@birddog-adventures

# Copy .npmrc (it will not need the GitHub token for shared-redis since it's pre-installed)
COPY .npmrc ./

# Install remaining dependencies (skipping GitHub Packages authentication)
RUN npm install

# Copy source code
COPY . .

# Build TypeScript
RUN npm run build

# Create production image
FROM node:23-alpine

WORKDIR /app

# Copy package.json 
COPY package.json ./

# Copy node_modules from builder stage
COPY --from=builder /app/node_modules ./node_modules

# Copy built application from builder stage
COPY --from=builder /app/dist ./dist
# Copy config files (both TypeScript and JSON files)
COPY --from=builder /app/config/*.ts ./config/
COPY --from=builder /app/config/*.json ./config/

# Set environment variables
ENV NODE_ENV=production

# Expose the application port
EXPOSE 8080

# Run the application
CMD ["node", "dist/src/index.js"]