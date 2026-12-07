const HttpError = require('../utils/HttpError');
const { env } = require('../config/env');
const { getPagination, buildPaginatedResponse } = require('../utils/pagination');
const { Report } = require('../models/Report');
const storageService = require('./storageService');

// Pide a la funcion Lambda (via API Gateway) que genere el reporte CSV del organizador.
// La Lambda consulta MongoDB, crea el archivo, lo guarda en S3 y registra el reporte.
async function requestReport(user) {
  if (!env.reports.serviceUrl) {
    throw new HttpError(503, 'El servicio de reportes no esta configurado');
  }

  let response;
  try {
    response = await fetch(`${env.reports.serviceUrl.replace(/\/+$/, '')}/reports`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': env.reports.apiKey,
      },
      body: JSON.stringify({ organizerId: user._id.toString() }),
    });
  } catch (_err) {
    throw new HttpError(502, 'No se pudo conectar con el servicio de reportes');
  }

  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new HttpError(502, body.error || 'El servicio de reportes respondio con un error');
  }

  return body;
}

async function listReports(user, query = {}) {
  const { page, limit, skip } = getPagination(query);
  const filter = user.role === 'admin' && query.all === 'true' ? {} : { organizer: user._id };

  const [items, total] = await Promise.all([
    Report.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Report.countDocuments(filter),
  ]);

  return buildPaginatedResponse(
    items.map((item) => item.toJSON()),
    total,
    page,
    limit
  );
}

// El bucket es privado: se entrega una URL firmada que vence en 15 minutos.
async function getDownloadUrl(reportId, user) {
  const report = await Report.findById(reportId);
  if (!report) {
    throw new HttpError(404, 'Reporte no encontrado');
  }

  const isOwner = report.organizer.toString() === user._id.toString();
  if (!isOwner && user.role !== 'admin') {
    throw new HttpError(404, 'Reporte no encontrado');
  }

  const url = await storageService.getPresignedReadUrl(report.key, 900);
  return { url, expiresIn: 900 };
}

module.exports = { requestReport, listReports, getDownloadUrl };
