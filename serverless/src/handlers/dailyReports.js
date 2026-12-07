import { signedUrl } from '../lib/storage.js';
import { sendEmail } from '../lib/email.js';
import { buildOrganizerReport, findOrganizersWithEvents } from '../services/reports.js';
import { sendUpcomingReminders } from '../services/reminders.js';

// Invocada por EventBridge todos los dias a las 11:00 PM (hora de Costa Rica).
// 1. Genera el reporte de cada organizador, lo guarda en S3 y le envia el enlace por correo.
// 2. Envia recordatorios de los eventos de las proximas 24 horas.
export const main = async (event, context) => {
  if (context) context.callbackWaitsForEmptyEventLoop = false;
  console.log('dailyReports iniciado', new Date().toISOString(), event?.source || 'manual');

  const organizers = await findOrganizersWithEvents();
  let reports = 0;
  let emails = 0;

  for (const organizer of organizers) {
    try {
      const report = await buildOrganizerReport(organizer._id.toString(), 'daily');
      reports += 1;
      // 7 dias es la vigencia maxima de una URL firmada de S3.
      const url = await signedUrl(report.key, 7 * 24 * 60 * 60);
      await sendEmail({
        to: organizer.email,
        subject: 'Tu reporte diario de EventHub',
        html: `<h2>Hola ${organizer.name}</h2>
          <p>Este es el resumen de tus eventos:</p>
          <ul>
            <li>Eventos: ${report.eventsCount}</li>
            <li>Reservaciones confirmadas: ${report.reservationsCount}</li>
            <li>Espacios reservados: ${report.spotsReserved}</li>
            <li>Ingresos: ${report.revenue}</li>
          </ul>
          <p><a href="${url}">Descargar reporte CSV</a> (enlace valido por 7 dias)</p>`,
        text: `Hola ${organizer.name}, descarga tu reporte diario aqui: ${url}`,
      });
      emails += 1;
    } catch (err) {
      console.error(`Error con el organizador ${organizer._id}:`, err.message);
    }
  }

  const reminders = await sendUpcomingReminders();
  const result = { reports, emails, reminders, finishedAt: new Date().toISOString() };
  console.log('dailyReports terminado', JSON.stringify(result));
  return result;
};
