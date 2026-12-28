#!/usr/bin/env bash
set -euo pipefail

REGION="${AWS_REGION:-ap-south-1}"
STACK_NAME="${AWS_STACK_NAME:-wanderspark}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CLIENT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
SERVER_ROOT="${TRIP_PLANNER_SERVER_DIR:-$CLIENT_ROOT/../trip-planner-server}"

for command_name in aws docker openssl python3 base64 curl; do
	if ! command -v "$command_name" >/dev/null 2>&1; then
		echo "Required command not found: $command_name" >&2
		exit 1
	fi
done

if [ ! -f "$SERVER_ROOT/Dockerfile" ]; then
	echo "Could not find the backend at $SERVER_ROOT." >&2
	echo "Set TRIP_PLANNER_SERVER_DIR to the trip-planner-server directory." >&2
	exit 1
fi

if ! docker info >/dev/null 2>&1; then
	echo "Docker must be running before deployment." >&2
	exit 1
fi

if ! ACCOUNT_ID="$(aws sts get-caller-identity \
	--region "$REGION" \
	--query Account \
	--output text)"; then
	echo "AWS credentials are unavailable. Sign in with 'aws login' first." >&2
	exit 1
fi

cat <<EOF
This will create AWS resources in $REGION (Mumbai):
  - EC2 t4g.small host, private RDS PostgreSQL db.t4g.micro
  - ECR repositories and an HTTPS endpoint with a Let's Encrypt certificate
AWS Free Plan credits will be consumed. AWS says the Free Plan account closes
when credits run out or after six months, whichever happens first. Do not
continue unless account $ACCOUNT_ID is on the no-charge AWS Free Plan.

EOF
read -r -p "Type DEPLOY to continue: " confirmation
if [ "$confirmation" != "DEPLOY" ]; then
	echo "Deployment cancelled."
	exit 0
fi

tag="deploy-$(date -u +%Y%m%d%H%M%S)"

echo "Creating or updating the AWS stack..."
aws cloudformation deploy \
	--template-file "$SCRIPT_DIR/template.yaml" \
	--stack-name "$STACK_NAME" \
	--capabilities CAPABILITY_IAM \
	--parameter-overrides \
		InstanceType="${AWS_INSTANCE_TYPE:-t4g.small}" \
	--tags Project=WanderSpark \
	--region "$REGION" \
	--no-fail-on-empty-changeset

stack_output() {
	aws cloudformation describe-stacks \
		--stack-name "$STACK_NAME" \
		--region "$REGION" \
		--query "Stacks[0].Outputs[?OutputKey=='$1'].OutputValue | [0]" \
		--output text
}

WEB_REPOSITORY_URI="$(stack_output WebRepositoryUri)"
API_REPOSITORY_URI="$(stack_output ApiRepositoryUri)"
INSTANCE_ID="$(stack_output InstanceId)"
DATABASE_ENDPOINT="$(stack_output DatabaseEndpoint)"
DATABASE_SECRET_ARN="$(stack_output DatabaseSecretArn)"
APP_SECRET_ARN="$(stack_output AppRuntimeSecretArn)"
PUBLIC_URL="$(stack_output PublicUrl)"
PUBLIC_HOSTNAME="$(stack_output PublicHostname)"

temp_dir="$(mktemp -d "${TMPDIR:-/tmp}/wanderspark-deploy.XXXXXX")"
chmod 700 "$temp_dir"
umask 077
trap 'rm -f "$temp_dir/instance-deploy.sh" "$temp_dir/ssm-input.json" "$temp_dir/current-secret.json" "$temp_dir/secret-input.json"; rmdir "$temp_dir"' EXIT

read -r -s -p "Gemini API key (optional; press Enter to skip): " gemini_api_key
printf '\n'
read -r -s -p "Google Places API key (optional; press Enter to skip): " places_api_key
printf '\n'
if [ -n "$gemini_api_key" ] || [ -n "$places_api_key" ]; then
	aws secretsmanager get-secret-value \
		--secret-id "$APP_SECRET_ARN" \
		--query SecretString \
		--output text \
		--region "$REGION" > "$temp_dir/current-secret.json"
	export CURRENT_SECRET_FILE="$temp_dir/current-secret.json"
	export SECRET_INPUT_FILE="$temp_dir/secret-input.json"
	export APP_SECRET_ARN_FOR_UPDATE="$APP_SECRET_ARN"
	export GEMINI_API_KEY_INPUT="$gemini_api_key"
	export PLACES_API_KEY_INPUT="$places_api_key"
	python3 <<'PY'
import json
import os
from pathlib import Path

secret = json.loads(Path(os.environ["CURRENT_SECRET_FILE"]).read_text())
if os.environ["GEMINI_API_KEY_INPUT"]:
    secret["GEMINI_API_KEY"] = os.environ["GEMINI_API_KEY_INPUT"]
if os.environ["PLACES_API_KEY_INPUT"]:
    secret["GOOGLE_PLACES_API_KEY"] = os.environ["PLACES_API_KEY_INPUT"]
payload = {
    "SecretId": os.environ["APP_SECRET_ARN_FOR_UPDATE"],
    "SecretString": json.dumps(secret),
}
Path(os.environ["SECRET_INPUT_FILE"]).write_text(json.dumps(payload))
PY
	aws secretsmanager put-secret-value \
		--cli-input-json "file://$temp_dir/secret-input.json" \
		--region "$REGION" >/dev/null
fi
unset gemini_api_key places_api_key GEMINI_API_KEY_INPUT PLACES_API_KEY_INPUT

echo "Building ARM64 images..."
docker build \
	--platform linux/arm64 \
	--build-arg NEXT_PUBLIC_API_URL= \
	--file "$CLIENT_ROOT/Dockerfile" \
	--tag "$WEB_REPOSITORY_URI:$tag" \
	"$CLIENT_ROOT"
docker build \
	--platform linux/arm64 \
	--file "$SERVER_ROOT/Dockerfile" \
	--tag "$API_REPOSITORY_URI:$tag" \
	"$SERVER_ROOT"

registry="${API_REPOSITORY_URI%%/*}"
aws ecr get-login-password --region "$REGION" |
	docker login --username AWS --password-stdin "$registry"
docker push "$API_REPOSITORY_URI:$tag"
docker push "$WEB_REPOSITORY_URI:$tag"

echo "Waiting for the instance to register with Systems Manager..."
instance_online=false
for attempt in $(seq 1 80); do
	ping_status="$(
		aws ssm describe-instance-information \
			--filters "Key=InstanceIds,Values=$INSTANCE_ID" \
			--region "$REGION" \
			--query 'InstanceInformationList[0].PingStatus' \
			--output text 2>/dev/null || true
	)"
	if [ "$ping_status" = "Online" ]; then
		instance_online=true
		break
	fi
	sleep 15
done
if [ "$instance_online" != "true" ]; then
	echo "EC2 did not become available in Systems Manager. Check its IAM role and boot logs." >&2
	exit 1
fi

export REMOTE_TEMPLATE="$SCRIPT_DIR/instance-deploy.sh"
export REMOTE_OUTPUT="$temp_dir/instance-deploy.sh"
export AWS_REGION_FOR_DEPLOY="$REGION"
export WEB_IMAGE="$WEB_REPOSITORY_URI:$tag"
export API_IMAGE="$API_REPOSITORY_URI:$tag"
export DB_HOST="$DATABASE_ENDPOINT"
export DB_SECRET_ARN="$DATABASE_SECRET_ARN"
export APP_SECRET_ARN_FOR_DEPLOY="$APP_SECRET_ARN"
export PUBLIC_HOSTNAME_FOR_DEPLOY="$PUBLIC_HOSTNAME"
export CADDYFILE_BASE64="$(base64 < "$SCRIPT_DIR/Caddyfile" | tr -d '\n')"
python3 <<'PY'
import os
from pathlib import Path

template = Path(os.environ["REMOTE_TEMPLATE"]).read_text()
values = {
    "AWS_REGION": os.environ["AWS_REGION_FOR_DEPLOY"],
    "WEB_IMAGE": os.environ["WEB_IMAGE"],
    "API_IMAGE": os.environ["API_IMAGE"],
    "DB_HOST": os.environ["DB_HOST"],
    "DB_SECRET_ARN": os.environ["DB_SECRET_ARN"],
    "APP_SECRET_ARN": os.environ["APP_SECRET_ARN_FOR_DEPLOY"],
    "PUBLIC_HOSTNAME": os.environ["PUBLIC_HOSTNAME_FOR_DEPLOY"],
    "CADDYFILE_BASE64": os.environ["CADDYFILE_BASE64"],
}
for name, value in values.items():
    if "\n" in value:
        raise SystemExit(f"Unexpected newline in deployment value: {name}")
    template = template.replace(f"__{name}__", value)
if "__" in template:
    raise SystemExit("A deployment placeholder was not replaced.")
Path(os.environ["REMOTE_OUTPUT"]).write_text(template)
PY

export INSTANCE_ID_FOR_DEPLOY="$INSTANCE_ID"
export SSM_INPUT_FILE="$temp_dir/ssm-input.json"
python3 <<'PY'
import json
import os
from pathlib import Path

remote_script = Path(os.environ["REMOTE_OUTPUT"]).read_text()
command = (
    "cat > /tmp/wanderspark-instance-deploy.sh <<'WANDERSPARK_SCRIPT'\n"
    + remote_script
    + "\nWANDERSPARK_SCRIPT\n"
    + "bash /tmp/wanderspark-instance-deploy.sh"
)
payload = {
    "DocumentName": "AWS-RunShellScript",
    "InstanceIds": [os.environ["INSTANCE_ID_FOR_DEPLOY"]],
    "Parameters": {"commands": [command]},
}
Path(os.environ["SSM_INPUT_FILE"]).write_text(json.dumps(payload))
PY

echo "Deploying containers and initializing the empty database..."
command_id="$(
	aws ssm send-command \
		--cli-input-json "file://$temp_dir/ssm-input.json" \
		--region "$REGION" \
		--query Command.CommandId \
		--output text
)"

while true; do
	command_status="$(
		aws ssm get-command-invocation \
			--command-id "$command_id" \
			--instance-id "$INSTANCE_ID" \
			--region "$REGION" \
			--query Status \
			--output text 2>/dev/null || true
	)"
	case "$command_status" in
		Success)
			break
			;;
		Failed | TimedOut | Cancelled | Cancelling)
			aws ssm get-command-invocation \
				--command-id "$command_id" \
				--instance-id "$INSTANCE_ID" \
				--region "$REGION" \
				--query '{Status:Status,Error:StandardErrorContent,Output:StandardOutputContent}' \
				--output json
			exit 1
			;;
	esac
	sleep 10
done

curl --fail --silent --show-error --retry 12 --retry-all-errors \
	--retry-delay 5 "$PUBLIC_URL/api/v1/health"
printf '\n'
curl --fail --silent --show-error --output /dev/null "$PUBLIC_URL/"

echo "Deployment is healthy: $PUBLIC_URL"
