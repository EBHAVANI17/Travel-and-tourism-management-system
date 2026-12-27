# --- deps + build ---
FROM node:20-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# rewrites (/api -> backend) are fixed at build time
ARG API_URL=http://backend:8081
# map tiles (public, baked into the browser bundle)
ARG NEXT_PUBLIC_TILE_URL=
ARG NEXT_PUBLIC_TILE_ATTRIBUTION=
ENV API_URL=$API_URL NEXT_TELEMETRY_DISABLED=1 NEXT_PUBLIC_TILE_URL=$NEXT_PUBLIC_TILE_URL NEXT_PUBLIC_TILE_ATTRIBUTION=$NEXT_PUBLIC_TILE_ATTRIBUTION
RUN npm run build

# --- run (standalone server, no dev dependencies) ---
FROM node:20-alpine
WORKDIR /app
ARG API_URL=http://backend:8081
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0 API_URL=$API_URL
RUN addgroup -S travvy && adduser -S travvy -G travvy
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
USER travvy
EXPOSE 3000
CMD ["node", "server.js"]
