# Test site in one container: the web server is public, the API stays on localhost.
# Sized for a 512 MB instance. Real production uses docker-compose.prod.yml instead (docs/DEPLOYMENT.md).
# Build from the repository root: docker build -f deploy/render/Dockerfile .
FROM maven:3.9-eclipse-temurin-21 AS api
WORKDIR /src
COPY deploy/render/maven-settings.xml /root/.m2/settings.xml
COPY backend/pom.xml .
RUN for i in 1 2 3; do mvn -B -q dependency:go-offline && exit 0; sleep 20; done; exit 1
COPY backend/src ./src
RUN mvn -B -q package -DskipTests && java -Djarmode=tools -jar target/travvy-api.jar extract --destination /out

FROM node:20-alpine AS web
WORKDIR /app
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ .
# Render passes its variables as build arguments
ARG RENDER_EXTERNAL_URL=http://localhost:3000
ARG NEXT_PUBLIC_GOOGLE_MAPS_KEY=
ENV API_URL=http://127.0.0.1:8081 NEXT_PUBLIC_TEST_SITE=true NEXT_PUBLIC_SITE_URL=$RENDER_EXTERNAL_URL NEXT_PUBLIC_GOOGLE_MAPS_KEY=$NEXT_PUBLIC_GOOGLE_MAPS_KEY NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:20-alpine
RUN apk add --no-cache openjdk21-jre-headless && addgroup -S travvy && adduser -S travvy -G travvy
WORKDIR /app
COPY --from=api /out ./api
COPY --from=web /app/.next/standalone ./web
COPY --from=web /app/.next/static ./web/.next/static
COPY --from=web /app/public ./web/public
COPY deploy/render/start.sh .
RUN chown -R travvy:travvy web/.next
USER travvy
CMD ["sh", "/app/start.sh"]
