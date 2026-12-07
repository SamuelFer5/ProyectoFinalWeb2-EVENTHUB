#!/usr/bin/env bash
# Despliega las Lambdas de EventHub, la HTTP API (API Gateway) y la regla diaria de EventBridge.
# Se ejecuta en AWS CloudShell (us-east-2). Se puede volver a ejecutar para actualizar.
set -euo pipefail
cd "$(dirname "$0")"
export AWS_PAGER=""
REGION="${AWS_REGION:-us-east-2}"
ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
ROLE="${ROLE_ARN:-arn:aws:iam::$ACCOUNT:role/PowerUserRole}"
PREFIX=eventhub
API_NAME=EventHubReportsAPI
BUCKET="${REPORTS_BUCKET:-eventhub-files-$ACCOUNT}"

if [ -z "${MONGODB_URI:-}" ]; then
  read -rsp "Pegue la MONGODB_URI (no se muestra) y presione Enter: " MONGODB_URI; echo
fi
if [ -z "${REPORTS_API_KEY:-}" ]; then
  read -rsp "Escriba la REPORTS_API_KEY compartida con el backend: " REPORTS_API_KEY; echo
fi
RESEND_API_KEY="${RESEND_API_KEY:-}"
export MONGODB_URI REPORTS_API_KEY RESEND_API_KEY BUCKET

# Bucket para imagenes y reportes.
# Solo la carpeta events/ (imagenes) es de lectura publica; reports/ queda privada y se descarga con URL firmada.
if ! aws s3api head-bucket --bucket "$BUCKET" 2>/dev/null; then
  aws s3api create-bucket --bucket "$BUCKET" --region "$REGION" \
    --create-bucket-configuration LocationConstraint="$REGION" >/dev/null
  echo "Bucket creado: $BUCKET"
fi
aws s3api put-public-access-block --bucket "$BUCKET" \
  --public-access-block-configuration BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=false,RestrictPublicBuckets=false
aws s3api put-bucket-policy --bucket "$BUCKET" --policy "{
  \"Version\": \"2012-10-17\",
  \"Statement\": [{
    \"Sid\": \"PublicEventImages\",
    \"Effect\": \"Allow\",
    \"Principal\": \"*\",
    \"Action\": \"s3:GetObject\",
    \"Resource\": \"arn:aws:s3:::$BUCKET/events/*\"
  }]
}"

npm install --omit=dev --no-audit --no-fund
rm -f function.zip
zip -qr function.zip package.json src node_modules

ENVFILE=$(mktemp)
trap 'rm -f "$ENVFILE"' EXIT
node -e 'console.log(JSON.stringify({Variables:{
  MONGODB_URI:process.env.MONGODB_URI,
  REPORTS_BUCKET:process.env.BUCKET,
  REPORTS_API_KEY:process.env.REPORTS_API_KEY,
  RESEND_API_KEY:process.env.RESEND_API_KEY,
  EMAIL_FROM:process.env.EMAIL_FROM||"EventHub <onboarding@resend.dev>"
}}))' > "$ENVFILE"

deploy_fn() {
  local name="$PREFIX-$1"
  if aws lambda get-function --function-name "$name" >/dev/null 2>&1; then
    aws lambda update-function-code --function-name "$name" --zip-file fileb://function.zip >/dev/null
    aws lambda wait function-updated --function-name "$name"
    aws lambda update-function-configuration --function-name "$name" --environment "file://$ENVFILE" >/dev/null
  else
    aws lambda create-function --function-name "$name" --runtime nodejs22.x --role "$ROLE" \
      --handler "src/handlers/$1.main" --timeout 60 --memory-size 256 \
      --environment "file://$ENVFILE" --zip-file fileb://function.zip >/dev/null
  fi
  aws lambda wait function-active-v2 --function-name "$name"
  echo "Lambda lista: $name"
}

API_ID=$(aws apigatewayv2 get-apis --query "Items[?Name=='$API_NAME'].ApiId | [0]" --output text)
if [ "$API_ID" = "None" ]; then
  API_ID=$(aws apigatewayv2 create-api --name "$API_NAME" --protocol-type HTTP --query ApiId --output text)
  aws apigatewayv2 create-stage --api-id "$API_ID" --stage-name '$default' --auto-deploy >/dev/null
fi

while read -r fn method path; do
  [ -z "$fn" ] && continue
  deploy_fn "$fn" </dev/null
  ARN="arn:aws:lambda:$REGION:$ACCOUNT:function:$PREFIX-$fn"
  KEY="$method $path"
  FOUND=$(aws apigatewayv2 get-routes --api-id "$API_ID" --query "Items[?RouteKey=='$KEY'].RouteId | [0]" --output text </dev/null)
  if [ "$FOUND" = "None" ]; then
    INT=$(aws apigatewayv2 create-integration --api-id "$API_ID" --integration-type AWS_PROXY \
      --integration-uri "$ARN" --payload-format-version 2.0 --query IntegrationId --output text </dev/null)
    aws apigatewayv2 create-route --api-id "$API_ID" --route-key "$KEY" --target "integrations/$INT" >/dev/null </dev/null
  fi
  aws lambda add-permission --function-name "$PREFIX-$fn" --statement-id apigw --action lambda:InvokeFunction \
    --principal apigateway.amazonaws.com --source-arn "arn:aws:execute-api:$REGION:$ACCOUNT:$API_ID/*" >/dev/null 2>&1 </dev/null || true
done < <(tr -d '\r' < routes.txt)

# Cron: todos los dias a las 11:00 PM de Costa Rica (05:00 UTC).
deploy_fn dailyReports
RULE_ARN=$(aws events put-rule --name $PREFIX-daily-reports --schedule-expression 'cron(0 5 * * ? *)' --query RuleArn --output text)
aws lambda add-permission --function-name $PREFIX-dailyReports --statement-id events --action lambda:InvokeFunction \
  --principal events.amazonaws.com --source-arn "$RULE_ARN" >/dev/null 2>&1 || true
aws events put-targets --rule $PREFIX-daily-reports \
  --targets "Id=1,Arn=arn:aws:lambda:$REGION:$ACCOUNT:function:$PREFIX-dailyReports" >/dev/null

rm -f function.zip
API_URL="https://$API_ID.execute-api.$REGION.amazonaws.com"
echo ""
echo "Listo. Configure en el backend (.env):"
echo "  REPORTS_SERVICE_URL=$API_URL"
echo "  STORAGE_BUCKET=$BUCKET"
echo "  STORAGE_REGION=$REGION"
echo "Prueba rapida: curl $API_URL/health"
