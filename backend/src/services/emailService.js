const { Resend } = require('resend');
const { env } = require('../config/env');

const resendClient = env.email.resendApiKey ? new Resend(env.email.resendApiKey) : null;
const testInbox = [];

async function sendEmail({ to, subject, html, text }) {
  if (env.isTest) {
    const entry = { to, subject, html, text, sentAt: new Date() };
    testInbox.push(entry);
    return { id: `test-${testInbox.length}`, simulated: true };
  }

  if (!resendClient) {
    console.log(`[Email local] Para: ${to} | Asunto: ${subject}`);
    if (text) console.log(text);
    return { id: 'local-console', simulated: true };
  }

  const { data, error } = await resendClient.emails.send({
    from: env.email.from,
    to,
    subject,
    html,
    text,
  });

  if (error) {
    throw new Error(`Error enviando correo con Resend: ${error.message}`);
  }

  return data;
}

async function sendVerificationEmail(user, token) {
  const verifyUrl = `${env.frontendUrl}/verify-email?token=${encodeURIComponent(token)}`;
  return sendEmail({
    to: user.email,
    subject: 'Verifica tu correo en EventHub',
    html: `
      <h2>Hola ${user.name}</h2>
      <p>Gracias por registrarte en EventHub. Haz clic en el siguiente enlace para verificar tu cuenta:</p>
      <p><a href="${verifyUrl}">Verificar correo</a></p>
      <p>Este enlace vence en 24 horas.</p>
    `,
    text: `Hola ${user.name}, verifica tu correo en EventHub usando este enlace: ${verifyUrl}`,
  });
}

async function sendPasswordResetEmail(user, token) {
  const resetUrl = `${env.frontendUrl}/reset-password?token=${encodeURIComponent(token)}`;
  return sendEmail({
    to: user.email,
    subject: 'Recuperacion de contrasena - EventHub',
    html: `
      <h2>Hola ${user.name}</h2>
      <p>Recibimos una solicitud para restablecer tu contrasena en EventHub.</p>
      <p><a href="${resetUrl}">Restablecer contrasena</a></p>
      <p>Este enlace es de un solo uso y vence en 30 minutos. Si no lo solicitaste, puedes ignorar este correo.</p>
    `,
    text: `Hola ${user.name}, restablece tu contrasena aqui: ${resetUrl} (vence en 30 minutos).`,
  });
}

function formatDate(date) {
  return new Date(date).toLocaleString('es-CR', {
    dateStyle: 'full',
    timeStyle: 'short',
    timeZone: 'America/Costa_Rica',
  });
}

async function sendReservationConfirmationEmail(user, event, reservation, ticket) {
  const ticketsUrl = `${env.frontendUrl}/my/reservations`;
  return sendEmail({
    to: user.email,
    subject: `Reservacion confirmada - ${event.title}`,
    html: `
      <h2>Hola ${user.name}</h2>
      <p>Tu reservacion para <strong>${event.title}</strong> fue confirmada.</p>
      <ul>
        <li>Fecha: ${formatDate(event.date)}</li>
        <li>Lugar: ${event.location}</li>
        <li>Espacios: ${reservation.quantity}</li>
        <li>Total: ${reservation.total}</li>
        <li>Codigo de entrada: ${ticket.code}</li>
      </ul>
      <p>Puedes ver tu entrada con el codigo QR en <a href="${ticketsUrl}">Mis reservaciones</a>.</p>
    `,
    text: `Hola ${user.name}, tu reservacion para ${event.title} fue confirmada. Codigo de entrada: ${ticket.code}. Ver entradas: ${ticketsUrl}`,
  });
}

async function sendReservationCancelledEmail(user, event, reservation, byOrganizer = false) {
  const reason = byOrganizer
    ? 'porque el organizador cancelo el evento'
    : 'tal como lo solicitaste';
  return sendEmail({
    to: user.email,
    subject: `Reservacion cancelada - ${event.title}`,
    html: `
      <h2>Hola ${user.name}</h2>
      <p>Tu reservacion de ${reservation.quantity} espacio(s) para <strong>${event.title}</strong> fue cancelada ${reason}.</p>
      <p>Tu entrada ya no es valida.</p>
    `,
    text: `Hola ${user.name}, tu reservacion para ${event.title} fue cancelada ${reason}.`,
  });
}

function getTestInbox() {
  return testInbox;
}

function clearTestInbox() {
  testInbox.length = 0;
}

module.exports = {
  sendEmail,
  sendVerificationEmail,
  sendPasswordResetEmail,
  sendReservationConfirmationEmail,
  sendReservationCancelledEmail,
  getTestInbox,
  clearTestInbox,
};
