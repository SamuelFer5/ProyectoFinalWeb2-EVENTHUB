import { handler, requireApiKey } from '../lib/http.js';
import { signedUrl } from '../lib/storage.js';
import { buildOrganizerReport } from '../services/reports.js';

// POST /reports (API Gateway). El backend Express envia { organizerId } y el encabezado x-api-key.
export const main = handler(async ({ headers, body }) => {
  requireApiKey(headers);
  const report = await buildOrganizerReport(body.organizerId, 'manual');
  return {
    reportId: report.reportId,
    key: report.key,
    eventsCount: report.eventsCount,
    reservationsCount: report.reservationsCount,
    downloadUrl: await signedUrl(report.key, 900),
    createdAt: report.createdAt,
  };
}, 201);
