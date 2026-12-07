export class AppError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const respond = (statusCode, body) => ({
  statusCode,
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
});

function parseBody(event) {
  if (!event.body) return {};
  const raw = event.isBase64Encoded ? Buffer.from(event.body, 'base64').toString('utf8') : event.body;
  try {
    return JSON.parse(raw);
  } catch {
    throw new AppError(400, 'El cuerpo no es JSON valido');
  }
}

// Envoltura comun: parseo de la peticion y manejo centralizado de errores.
export const handler = (fn, status = 200) => async (event, context) => {
  if (context) context.callbackWaitsForEmptyEventLoop = false;
  try {
    const result = await fn({
      headers: event.headers || {},
      query: event.queryStringParameters || {},
      body: parseBody(event),
    });
    return respond(status, result);
  } catch (err) {
    if (err instanceof AppError) return respond(err.status, { error: err.message });
    console.error(err);
    return respond(500, { error: 'Error interno' });
  }
};

// API Gateway HTTP API no trae API keys, asi que se valida un encabezado compartido con el backend.
export function requireApiKey(headers) {
  const expected = process.env.REPORTS_API_KEY;
  if (!expected || headers['x-api-key'] !== expected) {
    throw new AppError(401, 'API key invalida');
  }
}
