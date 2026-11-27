FROM python:3.12.10-slim-bookworm AS models
COPY studio/prepare-models.py /build/prepare-models.py
RUN python /build/prepare-models.py /models

FROM node:22.21.1-bookworm-slim AS studio
WORKDIR /build
COPY studio/package*.json ./
RUN npm ci --no-audit --no-fund
COPY studio/ ./
RUN npm run build

FROM nginx:1.28.0-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=studio /build/dist/ /usr/share/nginx/html/
COPY --from=models /models/ /usr/share/nginx/html/voice-assets/
COPY vendor/ /usr/share/nginx/html/vendor/
EXPOSE 8080
