FROM node:20-alpine AS builder

RUN apk add --update --no-cache openssl

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# Generate Prisma client and build project
RUN npx prisma generate
RUN npm run build

FROM node:20-alpine AS runner

RUN apk add --update --no-cache openssl

WORKDIR /app

ENV NODE_ENV=production

# Install only production dependencies
COPY package*.json ./

# Copy prisma schema so generate works
COPY --from=builder /app/src/prisma ./src/prisma
RUN npm ci --omit=dev
RUN npx prisma generate

# Copy built app
COPY --from=builder /app/dist ./dist

# Create non-root user for security
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 backenduser && \
    chown -R backenduser:nodejs /app

USER backenduser

EXPOSE 5000

CMD ["node", "dist/server.js"]
