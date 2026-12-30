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
# 3D map: a MapLibre style, other hosts it loads from, and terrain heights ("off" for flat ground)
ARG NEXT_PUBLIC_MAP_STYLE_URL=
ARG NEXT_PUBLIC_MAP_HOSTS=
ARG NEXT_PUBLIC_TERRAIN_URL=
# Google's photographic 3D map (a browser key, restricted to your site)
ARG NEXT_PUBLIC_GOOGLE_MAPS_KEY=
# public site address and business details (legal and contact pages, sitemap, share cards)
ARG NEXT_PUBLIC_SITE_URL=http://localhost:3000
ARG NEXT_PUBLIC_LEGAL_NAME=
ARG NEXT_PUBLIC_LEGAL_ADDRESS=
ARG NEXT_PUBLIC_SUPPORT_EMAIL=
ARG NEXT_PUBLIC_SUPPORT_PHONE=
ARG NEXT_PUBLIC_GRIEVANCE_OFFICER=
ARG NEXT_PUBLIC_GRIEVANCE_EMAIL=
ENV API_URL=$API_URL NEXT_TELEMETRY_DISABLED=1 NEXT_PUBLIC_TILE_URL=$NEXT_PUBLIC_TILE_URL NEXT_PUBLIC_TILE_ATTRIBUTION=$NEXT_PUBLIC_TILE_ATTRIBUTION \
    NEXT_PUBLIC_MAP_STYLE_URL=$NEXT_PUBLIC_MAP_STYLE_URL NEXT_PUBLIC_MAP_HOSTS=$NEXT_PUBLIC_MAP_HOSTS NEXT_PUBLIC_TERRAIN_URL=$NEXT_PUBLIC_TERRAIN_URL NEXT_PUBLIC_GOOGLE_MAPS_KEY=$NEXT_PUBLIC_GOOGLE_MAPS_KEY \
    NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL NEXT_PUBLIC_LEGAL_NAME=$NEXT_PUBLIC_LEGAL_NAME NEXT_PUBLIC_LEGAL_ADDRESS=$NEXT_PUBLIC_LEGAL_ADDRESS \
    NEXT_PUBLIC_SUPPORT_EMAIL=$NEXT_PUBLIC_SUPPORT_EMAIL NEXT_PUBLIC_SUPPORT_PHONE=$NEXT_PUBLIC_SUPPORT_PHONE \
    NEXT_PUBLIC_GRIEVANCE_OFFICER=$NEXT_PUBLIC_GRIEVANCE_OFFICER NEXT_PUBLIC_GRIEVANCE_EMAIL=$NEXT_PUBLIC_GRIEVANCE_EMAIL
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
# wait up to 3 s for photo hosts; the default of 0.25 s fails on a busy server
CMD ["node", "--network-family-autoselection-attempt-timeout=3000", "server.js"]
