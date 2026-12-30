#!/bin/sh
# Starts the API, waits until it is ready, then opens the public web server, so nobody meets a half-started site.
# If either one stops, the container stops and the platform restarts it.
SITE="${RENDER_EXTERNAL_URL:-http://localhost:3000}"
WEB_PORT="${PORT:-3000}"
cd "$(dirname "$0")" || exit 1

(cd api && PORT=8081 ALLOWED_ORIGINS="$SITE" PUBLIC_URL="$SITE" DB_POOL_SIZE=4 SERVER_TOMCAT_THREADS_MAX=20 SPRING_JMX_ENABLED=false \
  exec java -XX:+UseSerialGC -XX:TieredStopAtLevel=1 -Xmx150m -Xss512k -XX:MaxMetaspaceSize=150m -XX:ReservedCodeCacheSize=48m \
  -XX:+ExitOnOutOfMemoryError -jar travvy-api.jar) &
API=$!
trap 'kill $API $WEB 2>/dev/null; wait; exit 0' TERM INT

until wget -q -O /dev/null http://127.0.0.1:9091/actuator/health/readiness 2>/dev/null; do
  kill -0 $API 2>/dev/null || { echo "The API stopped while starting"; exit 1; }
  sleep 2
done

(cd web && PORT="$WEB_PORT" HOSTNAME=0.0.0.0 API_URL=http://127.0.0.1:8081 NODE_ENV=production exec node --max-old-space-size=110 --network-family-autoselection-attempt-timeout=3000 server.js) &
WEB=$!

while kill -0 $API 2>/dev/null && kill -0 $WEB 2>/dev/null; do sleep 5; done
echo "A process stopped; shutting down"
kill $API $WEB 2>/dev/null
wait
exit 1
