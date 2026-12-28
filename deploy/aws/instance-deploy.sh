#!/usr/bin/env bash
set -euo pipefail

AWS_REGION="__AWS_REGION__"
WEB_IMAGE="__WEB_IMAGE__"
API_IMAGE="__API_IMAGE__"
DB_HOST="__DB_HOST__"
DB_SECRET_ARN="__DB_SECRET_ARN__"
APP_SECRET_ARN="__APP_SECRET_ARN__"
PUBLIC_HOSTNAME="__PUBLIC_HOSTNAME__"
CADDYFILE_BASE64="__CADDYFILE_BASE64__"

APP_DIR=/opt/wanderspark
DB_SECRET_JSON="$(
	aws secretsmanager get-secret-value \
		--secret-id "$DB_SECRET_ARN" \
		--query SecretString \
		--output text \
		--region "$AWS_REGION"
)"
APP_SECRET_JSON="$(
	aws secretsmanager get-secret-value \
		--secret-id "$APP_SECRET_ARN" \
		--query SecretString \
		--output text \
		--region "$AWS_REGION"
)"
DB_USERNAME="$(jq -r '.username' <<<"$DB_SECRET_JSON")"
DB_PASSWORD="$(jq -r '.password' <<<"$DB_SECRET_JSON")"
ENCODED_DB_PASSWORD="$(
	python3 -c 'import sys, urllib.parse; print(urllib.parse.quote(sys.argv[1], safe=""))' \
		"$DB_PASSWORD"
)"
JWT_SECRET_KEY="$(jq -r '.JWT_SECRET_KEY' <<<"$APP_SECRET_JSON")"
GOOGLE_PLACES_API_KEY="$(jq -r '.GOOGLE_PLACES_API_KEY // ""' <<<"$APP_SECRET_JSON")"
GEMINI_API_KEY="$(jq -r '.GEMINI_API_KEY // ""' <<<"$APP_SECRET_JSON")"

install -d -m 700 "$APP_DIR"
umask 077
cat > "$APP_DIR/api.env" <<EOF
DATABASE_URL=postgresql+asyncpg://${DB_USERNAME}:${ENCODED_DB_PASSWORD}@${DB_HOST}:5432/tripplanner?ssl=require
JWT_SECRET_KEY=${JWT_SECRET_KEY}
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
GOOGLE_PLACES_API_KEY=${GOOGLE_PLACES_API_KEY}
GEMINI_API_KEY=${GEMINI_API_KEY}
GEMINI_MODEL=gemini-3.5-flash-lite
CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
DOCS_ENABLED=false
EOF
chmod 600 "$APP_DIR/api.env"

printf '%s' "$CADDYFILE_BASE64" | base64 -d > "$APP_DIR/Caddyfile"
chmod 600 "$APP_DIR/Caddyfile"

aws ecr get-login-password --region "$AWS_REGION" |
	docker login --username AWS --password-stdin "${API_IMAGE%%/*}"
docker pull "$API_IMAGE"
docker pull "$WEB_IMAGE"
docker pull caddy:2-alpine

docker network inspect wanderspark >/dev/null 2>&1 ||
	docker network create wanderspark

for container in wanderspark-api wanderspark-web wanderspark-proxy; do
	docker rm -f "$container" >/dev/null 2>&1 || true
done

docker run -d \
	--name wanderspark-api \
	--restart unless-stopped \
	--memory 512m \
	--network wanderspark \
	--network-alias api \
	--env-file "$APP_DIR/api.env" \
	"$API_IMAGE"

docker run -d \
	--name wanderspark-web \
	--restart unless-stopped \
	--memory 512m \
	--network wanderspark \
	--network-alias web \
	"$WEB_IMAGE"

docker run -d \
	--name wanderspark-proxy \
	--restart unless-stopped \
	--network wanderspark \
	--publish 80:80 \
	--publish 443:443 \
	--env "PUBLIC_HOSTNAME=$PUBLIC_HOSTNAME" \
	--volume "$APP_DIR/caddy-data:/data" \
	--volume "$APP_DIR/caddy-config:/config" \
	--volume "$APP_DIR/Caddyfile:/etc/caddy/Caddyfile:ro" \
	caddy:2-alpine

for attempt in $(seq 1 60); do
	if curl --fail --silent \
		--resolve "${PUBLIC_HOSTNAME}:443:127.0.0.1" \
		"https://${PUBLIC_HOSTNAME}/api/v1/health" >/dev/null; then
		docker exec wanderspark-api alembic current
		docker exec wanderspark-api python -m scripts.seed_destinations
		docker exec wanderspark-api python -m scripts.seed_routes
		if [ ! -f "$APP_DIR/geonames-india-imported-v3" ]; then
			docker exec wanderspark-api python -m scripts.import_geonames_india
			touch "$APP_DIR/geonames-india-imported-v3"
		fi
		echo "WanderSpark containers are healthy."
		exit 0
	fi

	if [ "$(docker inspect -f '{{.State.Running}}' wanderspark-api)" != "true" ]; then
		docker logs wanderspark-api
		exit 1
	fi
	sleep 5
done

docker logs wanderspark-api
docker logs wanderspark-proxy
echo "WanderSpark did not become healthy. Check Caddy certificate issuance and container logs." >&2
exit 1
