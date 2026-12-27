# Se construye desde la raíz del repositorio: docker build -f backend/Dockerfile .
FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json tsconfig.base.json ./
COPY shared shared
COPY backend/package.json backend/
COPY web/package.json web/
# npm ci compila shared (su "prepare"), por eso su código se copia antes.
RUN npm ci --workspace @nexa/backend --workspace @nexa/shared
COPY backend backend
RUN npm run build --workspace @nexa/backend

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
COPY shared/package.json shared/
COPY backend/package.json backend/
COPY web/package.json web/
# shared no se instala aquí (ya va dentro del compilado): se quita su "prepare", que npm ejecuta igual.
RUN (cd shared && npm pkg delete scripts.prepare) \
  && npm ci --omit=dev --ignore-scripts --workspace @nexa/backend && npm cache clean --force
# El código de shared ya va dentro del paquete compilado.
COPY --from=build /app/backend/dist backend/dist
USER node
EXPOSE 8080
CMD ["node", "backend/dist/main.js"]
