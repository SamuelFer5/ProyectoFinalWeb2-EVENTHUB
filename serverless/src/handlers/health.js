import { handler } from '../lib/http.js';

export const main = handler(async () => ({ status: 'ok', service: 'EventHub Lambda', timestamp: new Date().toISOString() }));
