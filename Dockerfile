# Build multi-stage: deps → build → runner.
# La imagen final solo lleva dist/ + dependencias de producción (sin devDeps,
# sin código fuente), corre como usuario sin privilegios y trae healthcheck.

FROM node:20-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci

FROM node:20-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

# Reinstala solo las dependencias de producción (deja fuera las devDependencies)
COPY --from=build /app/package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --from=build /app/dist ./dist

# El usuario 'node' ya existe en la imagen oficial: no correr como root
USER node

EXPOSE 3000

# Docker marca el contenedor como unhealthy si /health deja de responder.
# wget viene en busybox (alpine), no hace falta instalar curl.
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -q -O- http://127.0.0.1:3000/health || exit 1

CMD ["node", "dist/server.js"]
