# EventHub - Funciones serverless (AWS Lambda)

Funciones independientes del backend Express, desplegadas en AWS Lambda y expuestas con API Gateway (HTTP API).
Siguen la misma estructura del Workshop 11: `handlers`, `services`, `lib`, `routes.txt` y `deploy.sh`.

## Funciones

| Lambda | Disparador | Que hace |
|---|---|---|
| `eventhub-generateReport` | `POST /reports` (API Gateway) | Recibe `{ organizerId }`, consulta MongoDB, genera un CSV, lo guarda en S3, registra el reporte en la coleccion `reports` y devuelve una URL firmada |
| `eventhub-health` | `GET /health` (API Gateway) | Verifica que la API responde |
| `eventhub-dailyReports` | EventBridge `cron(0 5 * * ? *)` | Todos los dias a las 11:00 PM (hora de Costa Rica) genera el reporte de cada organizador, lo guarda en S3 y se lo envia por correo. Tambien envia recordatorios de los eventos de las proximas 24 horas |

## Comunicacion con el backend

1. El organizador presiona "Generar reporte" en el frontend.
2. El backend (`POST /api/reports`) llama a `REPORTS_SERVICE_URL/reports` con el encabezado `x-api-key`.
3. La Lambda genera el CSV, lo sube a S3 y responde con `reportId`, `key` y `downloadUrl`.
4. El backend lista los reportes desde la coleccion `reports` y entrega URLs firmadas para descargarlos.

## Despliegue (AWS CloudShell, us-east-2)

1. En MongoDB Atlas permita el acceso de red desde Lambda (para pruebas `0.0.0.0/0`).
2. Suba esta carpeta a CloudShell y ejecute:

```bash
RESEND_API_KEY=re_xxx bash deploy.sh
```

El script pide `MONGODB_URI` y `REPORTS_API_KEY` sin mostrarlas, crea el bucket privado, despliega las Lambdas,
la HTTP API y la regla de EventBridge. Al final imprime `REPORTS_SERVICE_URL` para el `.env` del backend.

El rol de ejecucion por defecto es `PowerUserRole`; se cambia con `ROLE_ARN`.

## Evidencia del cron

```bash
aws logs tail /aws/lambda/eventhub-dailyReports --since 1d
aws s3 ls s3://<bucket>/reports/ --recursive
```

## Pruebas y ejecucion local

```bash
npm install
npm test                                   # pruebas del generador CSV
MONGODB_URI=... REPORTS_BUCKET=... REPORTS_API_KEY=abc npm run invoke:report -- <organizerId>
```
