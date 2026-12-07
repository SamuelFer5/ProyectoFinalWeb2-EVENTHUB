# Evidencias de EventHub

Evidencias pedidas en la seccion 9.3 del enunciado, tomadas del despliegue en produccion
(`https://3-151-178-87.sslip.io`, AWS us-east-2) el 7 de diciembre de 2026.

## 1. Capturas de funcionamiento

| Archivo | Que muestra |
|---|---|
| `capturas/01-inicio.jpg` | Pagina principal con buscador y filtros |
| `capturas/02-listado-eventos.jpg` | Listado publico de eventos publicados |
| `capturas/03-detalle-evento.jpg` | Detalle de un evento con cupos disponibles |
| `capturas/04-login-con-google.jpg` | Inicio de sesion local y con Google OAuth |
| `capturas/05-registro.jpg` | Registro con eleccion de rol |
| `capturas/06-correo-verificado.jpg` | Verificacion de correo completada desde el enlace del correo |
| `capturas/24-ec2-servidor.jpg` | Instancia EC2 donde corren el backend (pm2) y el frontend (nginx) |

## 2. Correos enviados (Resend)

| Archivo | Correo |
|---|---|
| `capturas/10-correos-bandeja.jpg` | Bandeja con los correos de EventHub |
| `capturas/11-correo-verificacion.jpg` | Verificacion de cuenta |
| `capturas/12-correo-reserva-confirmada.jpg` | Confirmacion de reservacion con codigo de entrada |
| `capturas/13-correo-reserva-cancelada.jpg` | Cancelacion de reservacion |
| `capturas/14-correo-recuperacion.jpg` | Recuperacion de contrasena |
| `capturas/15-correo-recordatorio.jpg` | Recordatorio enviado por el cron diario |

## 3. Reportes generados

- `reportes-generados.txt`: reportes guardados en la coleccion `reports` (manuales y diarios).
- `reporte-manual.csv`: reporte pedido desde el dashboard del organizador (backend -> API Gateway -> Lambda).
- `reporte-diario.csv`: reporte generado automaticamente por el cron (`eventhub-dailyReports`) el 7 de diciembre a las 11:00 p. m.

## 4. Ejecucion automatica del cron job

- `capturas/22-eventbridge-cron.jpg`: regla `eventhub-daily-reports` habilitada con `cron(0 5 * * ? *)`
  (todos los dias a las 11:00 p. m. hora de Costa Rica).
- `cron-ejecucion-automatica.txt`: logs de CloudWatch de la ejecucion disparada por EventBridge.

## 5. Almacenamiento en S3

- `capturas/20-s3-reportes-csv.jpg`: reportes CSV en `reports/<organizador>/`.
- `capturas/21-s3-imagenes-eventos.jpg`: imagenes de eventos en `events/` (lectura publica solo en ese prefijo).
- `capturas/23-lambdas.jpg`: funciones Lambda desplegadas.

## 6. Pruebas automatizadas

- `pruebas-backend.txt`: 25 pruebas con Jest + Supertest (concurrencia, auth, reservaciones, comentarios, dashboards, RBAC).
- `pruebas-serverless.txt`: 3 pruebas con `node:test` de la generacion de CSV.
- `prueba-produccion.txt`: 35 verificaciones de punta a punta contra la API desplegada.
