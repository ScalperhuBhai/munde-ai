FROM node:22.21.1-bookworm-slim AS studio
WORKDIR /build/studio
COPY studio/package*.json ./
RUN npm ci --no-audit --no-fund
COPY studio/ ./
COPY vendor/ /build/vendor/
RUN npm run build

FROM nginx:1.28.0-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=studio /build/studio/dist/ /usr/share/nginx/html/
EXPOSE 8080
