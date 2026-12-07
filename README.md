# EventHub - Proyecto Final Web II

Plataforma Full Stack para la publicacion, administracion y reservacion de eventos.

Equipo: Samuel Fernandez Ramirez y Alejandro Corrales Rivera.

## Contenido

- [Arquitectura general](#arquitectura-general)
- [Diagrama de componentes](#diagrama-de-componentes)
- [Diagrama de base de datos](#diagrama-de-base-de-datos)
- [Funcionalidades](#funcionalidades)
- [Instalacion local](#instalacion-local)
- [Variables de entorno](#variables-de-entorno)
- [Endpoints](#endpoints)
- [Integraciones externas](#integraciones-externas)
- [Pruebas automatizadas](#pruebas-automatizadas)
- [Despliegue](#despliegue)
- [Evidencias](#evidencias)
- [Uso de herramientas de IA](#uso-de-herramientas-de-ia)

## Arquitectura general

```
ProyectoFinalWeb2-EVENTHUB/
  backend/      API REST en Node.js + Express 5 + MongoDB (Mongoose)
  frontend/     Aplicacion Nuxt 4 + Vue 3 + Sass (consume la API por HTTP)
  serverless/   Funciones AWS Lambda (reportes CSV, cron diario y recordatorios)
  deploy/       Configuracion de nginx y script de despliegue en EC2
```

### Capas del backend

```
backend/src/
  config/         Variables de entorno y conexion a MongoDB
  models/         Esquemas de Mongoose (User, Session, Category, Event, Reservation, Ticket, Review, Report)
  repositories/   Consultas directas a base de datos
  services/       Logica de negocio e integraciones (correo, S3, Lambda)
  controllers/    Manejo de peticiones y respuestas HTTP
  routes/         Endpoints y middlewares por ruta
  middlewares/    Autenticacion, roles, validacion, rate limit, logs, subida de archivos y errores
  validators/     Esquemas de validacion con Zod
  utils/          HttpError, tokens y paginacion
  docs/           Especificacion OpenAPI (Swagger UI y Scalar)
```

El flujo de una peticion es: `route -> middlewares (auth, rol, validacion) -> controller -> service -> repository -> model`.
Los controladores no tienen logica de negocio; los errores se lanzan como `HttpError` y los atrapa el middleware central `errorHandler`.

### Frontend

```
frontend/app/
  composables/   Toda la logica de llamadas a la API (useApi, useAuth, useEvents, useReservations, ...)
  components/    Componentes que solo muestran datos (EventCard, TicketCard, StatCard, BarChart, ...)
  pages/         Paginas por rol: publico, asistente (/my), organizador (/organizer) y admin (/admin)
  middleware/    Proteccion de rutas por sesion y rol (la autorizacion real la hace el backend)
  assets/scss/   Estilos con Sass y variables
```

## Diagrama de componentes

```mermaid
flowchart LR
  U[Usuario / Navegador] --> F[Frontend Nuxt]
  F -- HTTP + JWT --> B[Backend Express]
  B --> M[(MongoDB Atlas)]
  B -- imagenes --> S3[(Amazon S3)]
  B -- correos --> R[Resend]
  B -- POST /reports + x-api-key --> G[API Gateway HTTP API]
  G --> L1[Lambda generateReport]
  E[EventBridge cron 11:00 PM] --> L2[Lambda dailyReports]
  L1 --> M
  L1 -- CSV --> S3
  L2 --> M
  L2 -- CSV --> S3
  L2 -- reporte y recordatorios --> R
  F -- Google Identity Services --> GO[Google OAuth]
  B -- verifica idToken --> GO
```

## Diagrama de base de datos

```mermaid
erDiagram
  USER ||--o{ SESSION : tiene
  USER ||--o{ EVENT : organiza
  CATEGORY ||--o{ EVENT : clasifica
  USER ||--o{ RESERVATION : hace
  EVENT ||--o{ RESERVATION : recibe
  RESERVATION ||--|| TICKET : genera
  USER ||--o{ REVIEW : escribe
  EVENT ||--o{ REVIEW : recibe
  USER ||--o{ REPORT : recibe

  USER {
    ObjectId _id
    string name
    string email
    string passwordHash
    string role
    string authProvider
    bool isEmailVerified
    bool isActive
  }
  SESSION {
    ObjectId user
    string refreshTokenHash
    date expiresAt
  }
  CATEGORY {
    string name
    string slug
    bool isActive
  }
  EVENT {
    string title
    ObjectId category
    ObjectId organizer
    date date
    int capacity
    int availableSpots
    number price
    string status
    number averageRating
  }
  RESERVATION {
    ObjectId event
    ObjectId user
    int quantity
    number total
    string status
    date reminderSentAt
  }
  TICKET {
    string code
    ObjectId reservation
    ObjectId event
    ObjectId user
    string status
    date usedAt
  }
  REVIEW {
    ObjectId event
    ObjectId user
    int rating
    string comment
    bool isHidden
  }
  REPORT {
    ObjectId organizer
    string type
    string key
    int eventsCount
  }
```

Indices importantes:

| Coleccion | Indice | Para que |
|---|---|---|
| reservations | `{ event, user }` unico parcial (`status: confirmed`) | Una reservacion activa por usuario y evento |
| tickets | `code` unico, `reservation` unico | Identificador unico de la entrada |
| reviews | `{ event, user }` unico | Una calificacion por usuario y evento |
| events | `{ status, date }`, `{ category, status }`, `{ organizer, createdAt }` | Busquedas y dashboards |
| sessions | `expiresAt` TTL | Borrado automatico de sesiones vencidas |

### Concurrencia en reservaciones

La reserva descuenta espacios con una sola operacion atomica:

```js
Event.findOneAndUpdate(
  { _id, status: 'published', date: { $gt: now }, availableSpots: { $gte: quantity } },
  { $inc: { availableSpots: -quantity } }
)
```

MongoDB aplica el filtro y la actualizacion sobre el documento de forma atomica, por lo que si dos usuarios piden el ultimo espacio al mismo
tiempo solo uno obtiene el documento; el otro recibe `409`. Si luego falla el guardado de la reservacion, los espacios se devuelven.
Las pruebas `tests/integration/reservations.test.js` lanzan 10 reservas simultaneas sobre 3 espacios y verifican que nunca hay sobreventa.

## Funcionalidades

| Requerimiento | Implementacion |
|---|---|
| RF-01 / RF-02 | Registro, login con Argon2, JWT de acceso + refresh token rotativo con sesiones en MongoDB, Google OAuth 2.0, verificacion de correo, recuperacion y restablecimiento con token de un solo uso |
| RF-03 | Roles `admin`, `organizer`, `attendee` validados en el backend con `authorize(...)` |
| RF-04 | CRUD de eventos, publicacion y cancelacion, imagen en S3, filtros por categoria, fecha, ubicacion, precio y texto |
| RF-05 | Reservaciones atomicas, historial y cancelacion hasta 24 h antes del evento |
| RF-06 | Entrada digital con codigo UUID y QR; validacion de ingreso de un solo uso por el organizador |
| RF-07 | Comentarios y calificaciones solo de asistentes con reservacion en eventos finalizados, promedio por agregacion, moderacion |
| RF-08 / RF-09 | Dashboards del organizador y del administrador con agregaciones de MongoDB |
| RF-10 | Correos de verificacion, recuperacion, confirmacion y cancelacion de reservacion (backend) y recordatorios (Lambda) |
| RC-01 a RC-04 | Lambda de reportes CSV + API Gateway + S3 + EventBridge diario (ver `serverless/README.md`) |

## Instalacion local

Requisitos: Node.js 24+ y MongoDB (local, Docker o Atlas).

```bash
# MongoDB con Docker (opcional)
docker run -d --name eventhub-mongo -p 27017:27017 mongo:7

# Backend (http://localhost:3000)
cd backend
npm install
cp .env.example .env      # completar valores
npm run seed              # categorias base y usuario administrador
npm run dev

# Frontend (http://localhost:3001)
cd frontend
npm install
cp .env.example .env
npm run dev
```

Sin `RESEND_API_KEY` los correos se muestran en la consola del backend (solo para desarrollo).
Sin las variables `STORAGE_*` la subida de imagenes responde `503`.

Documentacion interactiva de la API:

- Swagger UI: `http://localhost:3000/docs`
- Scalar: `http://localhost:3000/docs/scalar`
- OpenAPI JSON: `http://localhost:3000/openapi.json`

## Variables de entorno

### backend/.env

| Variable | Descripcion |
|---|---|
| `PORT`, `NODE_ENV` | Puerto y entorno (`production` en el servidor) |
| `MONGODB_URI`, `MONGODB_URI_TEST` | Conexion a MongoDB y base de datos de pruebas |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | Secretos para firmar los tokens |
| `JWT_ACCESS_EXPIRES_IN`, `JWT_REFRESH_EXPIRES_DAYS` | Vigencia de los tokens |
| `CORS_ORIGIN`, `FRONTEND_URL` | Origenes permitidos y URL del frontend (para los enlaces de los correos y del QR) |
| `GOOGLE_CLIENT_ID` | Cliente OAuth de Google |
| `RESEND_API_KEY`, `EMAIL_FROM` | Envio de correos con Resend |
| `STORAGE_REGION`, `STORAGE_BUCKET`, `STORAGE_ACCESS_KEY_ID`, `STORAGE_SECRET_ACCESS_KEY`, `STORAGE_PUBLIC_URL` | Bucket de S3 para imagenes y reportes |
| `REPORTS_SERVICE_URL`, `REPORTS_API_KEY` | URL de API Gateway y clave compartida con la Lambda |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | Usuario administrador creado por `npm run seed` |

### frontend/.env

| Variable | Descripcion |
|---|---|
| `NUXT_PUBLIC_API_BASE` | URL base de la API (`http://localhost:3000/api` o `/api` detras de nginx) |
| `NUXT_PUBLIC_GOOGLE_CLIENT_ID` | Mismo cliente OAuth de Google |

### serverless (las configura `deploy.sh`)

`MONGODB_URI`, `REPORTS_BUCKET`, `REPORTS_API_KEY`, `RESEND_API_KEY`, `EMAIL_FROM`.

## Endpoints

La documentacion completa con esquemas esta en `/docs`. Resumen:

| Metodo | Ruta | Acceso |
|---|---|---|
| POST | `/api/auth/register`, `/login`, `/google`, `/refresh`, `/logout` | Publico |
| POST | `/api/auth/verify-email`, `/resend-verification`, `/forgot-password`, `/reset-password` | Publico |
| GET | `/api/auth/me`, `/api/auth/sessions` · POST `/api/auth/logout-all` | Autenticado |
| GET/PATCH | `/api/users/me` | Autenticado |
| GET/PATCH | `/api/users`, `/api/users/:id` | Admin |
| GET | `/api/categories`, `/api/categories/:id` | Publico |
| POST/PATCH/DELETE | `/api/categories/:id` | Admin |
| GET | `/api/events`, `/api/events/:id` | Publico |
| GET | `/api/events/mine` · `/api/events/admin/all` | Organizador · Admin |
| POST/PATCH | `/api/events`, `/:id`, `/:id/publish`, `/:id/cancel`, `/:id/image` | Organizador dueno o admin |
| POST | `/api/events/:id/reservations` | Asistente |
| GET | `/api/events/:id/reservations` | Organizador dueno o admin |
| GET | `/api/reservations/mine`, `/api/reservations/:id` · PATCH `/:id/cancel` | Autenticado (dueno) |
| GET | `/api/reservations` | Admin |
| GET | `/api/tickets/mine`, `/api/tickets/:id` | Asistente dueno |
| GET/PATCH | `/api/tickets/code/:code`, `/api/tickets/code/:code/check-in` | Organizador del evento o admin |
| GET · POST | `/api/events/:id/reviews` | Publico · Asistente con reservacion |
| PATCH/DELETE | `/api/reviews/:id` | Autor (admin puede eliminar) |
| GET · PATCH | `/api/reviews` · `/api/reviews/:id/moderate` | Admin |
| GET | `/api/dashboard/organizer` · `/api/dashboard/admin` | Organizador · Admin |
| POST/GET | `/api/reports` · GET `/api/reports/:id/download` | Organizador o admin |

Formato de error uniforme: `{ "error": "mensaje", "requestId": "...", "details": [...] }`. En produccion no se envian stack traces.

## Integraciones externas

| Servicio | Uso |
|---|---|
| MongoDB Atlas | Base de datos principal |
| Google OAuth 2.0 | Login con Google: el frontend obtiene el `idToken` y el backend lo verifica con `google-auth-library` |
| Resend | Correos de verificacion, recuperacion, reservaciones, reportes y recordatorios |
| Amazon S3 | Imagenes de eventos (`events/`, lectura publica) y reportes CSV (`reports/`, privados con URL firmada) |
| AWS Lambda + API Gateway | `generateReport`: genera el CSV bajo demanda; el backend lo llama con `REPORTS_SERVICE_URL` |
| Amazon EventBridge | Ejecuta `dailyReports` todos los dias a las 11:00 PM (hora de Costa Rica) |

## Pruebas automatizadas

```bash
cd backend && npm test        # Jest + Supertest (base de datos MONGODB_URI_TEST)
cd serverless && npm test     # node:test para el generador de CSV
```

| Archivo | Cubre |
|---|---|
| `tests/unit/authService.test.js` | Servicio de autenticacion (registro, Google, refresh) |
| `tests/integration/auth.test.js` | Registro, verificacion, login, refresh con rotacion, logout, recuperacion de contrasena |
| `tests/integration/usersAndCategories.test.js` | Autorizacion 401/403 por rol, usuarios y categorias |
| `tests/integration/events.test.js` | Ciclo de vida de eventos, permisos por dueno, filtros y validaciones |
| `tests/integration/reservations.test.js` | Reservas, validaciones, concurrencia, cancelacion, entradas y check-in de un solo uso |
| `tests/integration/reviews.test.js` | Reglas de calificacion, promedio y moderacion |
| `tests/integration/dashboards.test.js` | Dashboards y reportes (llamada a la Lambda simulada) |

## Despliegue

1. **MongoDB Atlas**: crear el cluster y permitir acceso de red desde EC2 y Lambda.
2. **Serverless** (AWS CloudShell): `cd serverless && RESEND_API_KEY=re_xxx bash deploy.sh`. Crea el bucket, las Lambdas,
   la HTTP API y la regla de EventBridge, e imprime `REPORTS_SERVICE_URL`.
3. **Backend y frontend** (EC2 con Amazon Linux 2023, como en el Workshop 12):
   - Abrir el puerto 80 en el Security Group.
   - Clonar el repositorio, crear `backend/.env` con `NODE_ENV=production`, `CORS_ORIGIN=http://<ip-publica>`,
     `FRONTEND_URL=http://<ip-publica>` y el resto de valores.
   - Ejecutar `bash deploy/ec2-setup.sh`. Levanta la API con pm2, genera el frontend y configura nginx (`deploy/nginx.conf`).
4. En Google Cloud Console agregar la URL publica como origen autorizado del cliente OAuth.

## Evidencias

Las evidencias del despliegue en produccion estan en [`docs/evidencias/`](docs/evidencias/README.md):
capturas de la aplicacion, correos enviados con Resend, reportes CSV, ejecucion automatica del cron,
almacenamiento en S3 y salida de las pruebas automatizadas.

Comandos para regenerarlas:

- Pruebas: `cd backend && npm test` y `cd serverless && npm test`.
- Bucket: `aws s3 ls s3://<bucket>/ --recursive`.
- Cron: `aws logs tail /aws/lambda/eventhub-dailyReports --since 1d`.

## Uso de herramientas de IA

Se utilizo un asistente de IA (Claude) como apoyo en las partes mas complejas del proyecto:

- Control de concurrencia en las reservaciones (actualizacion atomica de cupos e indice unico por usuario y evento).
- Funcion serverless de reportes y su ejecucion programada con EventBridge.
- Despliegue en AWS (EC2, S3, Lambda, API Gateway, IAM y HTTPS).
- Pruebas de concurrencia e integracion.

Todo el codigo generado fue revisado, probado y adaptado por el equipo, que es responsable de explicarlo y defenderlo.
