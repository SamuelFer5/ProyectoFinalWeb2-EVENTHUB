import { getDb } from '../lib/db.js';
import { sendEmail } from '../lib/email.js';

// Busca reservaciones confirmadas de eventos que ocurren en las proximas 24 horas
// y envia un recordatorio una sola vez (reminderSentAt evita duplicados).
export async function sendUpcomingReminders(now = new Date()) {
  const db = await getDb();
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  const pending = await db.collection('reservations').aggregate([
    { $match: { status: 'confirmed', reminderSentAt: { $exists: false } } },
    { $lookup: { from: 'events', localField: 'event', foreignField: '_id', as: 'event' } },
    { $unwind: '$event' },
    { $match: { 'event.status': 'published', 'event.date': { $gt: now, $lte: tomorrow } } },
    { $lookup: { from: 'users', localField: 'user', foreignField: '_id', as: 'user' } },
    { $unwind: '$user' },
  ]).toArray();

  let sent = 0;
  for (const r of pending) {
    const date = new Date(r.event.date).toLocaleString('es-CR', { dateStyle: 'full', timeStyle: 'short', timeZone: 'America/Costa_Rica' });
    try {
      await sendEmail({
        to: r.user.email,
        subject: `Recordatorio: ${r.event.title} es pronto`,
        html: `<h2>Hola ${r.user.name}</h2><p>Te recordamos que <strong>${r.event.title}</strong> es el ${date} en ${r.event.location}.</p><p>Lleva tu entrada con el codigo QR desde EventHub.</p>`,
        text: `Hola ${r.user.name}, ${r.event.title} es el ${date} en ${r.event.location}.`,
      });
      await db.collection('reservations').updateOne({ _id: r._id }, { $set: { reminderSentAt: new Date() } });
      sent += 1;
    } catch (err) {
      console.error(`No se pudo enviar el recordatorio de ${r._id}:`, err.message);
    }
  }
  return sent;
}
