FROM node:26-alpine AS base
WORKDIR /app
COPY package.json package-lock.json ./
COPY shared/package.json shared/
COPY backend/package.json backend/
COPY frontend/package.json frontend/

FROM base AS web
RUN npm ci --ignore-scripts --no-audit --no-fund -w shared -w frontend
COPY tsconfig.base.json ./
COPY shared shared
COPY frontend frontend
RUN npm run build

FROM base AS servidor
RUN npm ci --ignore-scripts --no-audit --no-fund --omit=dev -w shared -w backend
COPY shared shared
COPY backend backend
COPY --from=web /app/frontend/dist frontend/dist

FROM node:26-alpine
ENV NODE_ENV=production DIR_WEB=/app/frontend/dist PUERTO=3000
WORKDIR /app
COPY --from=servidor /app ./
USER node
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --start-interval=1s \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/api/salud').then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "backend/src/servidor.ts"]
