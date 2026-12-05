# syntax=docker/dockerfile:1

##############################
# 1. Build the static bundle
##############################
FROM node:20-alpine AS builder
WORKDIR /app

# Pass build arguments for Vite environment variables
ARG VITE_CLERK_PUBLISHABLE_KEY
ARG VITE_BACKEND_URL

# Set the environment variables for the build process
ENV VITE_CLERK_PUBLISHABLE_KEY=$VITE_CLERK_PUBLISHABLE_KEY
ENV VITE_BACKEND_URL=$VITE_BACKEND_URL

# Install dependencies
COPY package*.json ./
RUN npm ci

# Copy the rest of the application code
COPY . .

# Build the application
RUN npm run build

##############################
# 2. Serve the static SPA
##############################
FROM node:20-alpine AS runner
WORKDIR /app

# Install `serve` for serving the static files
RUN npm install -g serve

# Copy the built application from the builder stage
COPY --from=builder /app/dist ./dist

# Expose the port
EXPOSE 3000

# Serve the application
CMD ["serve", "-s", "dist", "-l", "3000"]