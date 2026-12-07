import { ObjectId } from 'mongodb';
import { getDb } from '../lib/db.js';
import { saveFile } from '../lib/storage.js';
import { AppError } from '../lib/http.js';
import { REPORT_HEADERS, buildEventRows, summarize, toCsv } from './csv.js';

// Eventos del organizador con sus totales de reservaciones (una sola agregacion).
async function getOrganizerEvents(db, organizerId) {
  return db.collection('events').aggregate([
    { $match: { organizer: organizerId } },
    { $lookup: { from: 'reservations', localField: '_id', foreignField: 'event', as: 'reservations' } },
    {
      $project: {
        title: 1, date: 1, status: 1, capacity: 1, availableSpots: 1,
        confirmed: { $size: { $filter: { input: '$reservations', cond: { $eq: ['$$this.status', 'confirmed'] } } } },
        cancelled: { $size: { $filter: { input: '$reservations', cond: { $eq: ['$$this.status', 'cancelled'] } } } },
        revenue: {
          $sum: {
            $map: {
              input: { $filter: { input: '$reservations', cond: { $eq: ['$$this.status', 'confirmed'] } } },
              in: '$$this.total',
            },
          },
        },
      },
    },
    { $sort: { date: 1 } },
  ]).toArray();
}

export async function buildOrganizerReport(organizerIdText, type = 'manual') {
  if (!ObjectId.isValid(organizerIdText)) throw new AppError(400, 'organizerId invalido');
  const organizerId = new ObjectId(organizerIdText);
  const db = await getDb();

  const organizer = await db.collection('users').findOne({ _id: organizerId, role: { $in: ['organizer', 'admin'] } });
  if (!organizer) throw new AppError(404, 'Organizador no encontrado');

  const events = await getOrganizerEvents(db, organizerId);
  const csv = toCsv(REPORT_HEADERS, buildEventRows(events));
  const now = new Date();
  const key = `reports/${organizerIdText}/${type}-${now.toISOString().replace(/[:.]/g, '-')}.csv`;

  // BOM para que Excel abra bien las tildes.
  await saveFile(key, `﻿${csv}`, 'text/csv; charset=utf-8');

  const report = {
    organizer: organizerId,
    type,
    format: 'csv',
    key,
    ...summarize(events),
    createdAt: now,
    updatedAt: now,
  };
  const { insertedId } = await db.collection('reports').insertOne(report);

  return { reportId: insertedId.toString(), ...report };
}

// Organizadores activos que tienen al menos un evento.
export async function findOrganizersWithEvents() {
  const db = await getDb();
  const ids = await db.collection('events').distinct('organizer');
  return db.collection('users').find({ _id: { $in: ids }, isActive: true }).toArray();
}
