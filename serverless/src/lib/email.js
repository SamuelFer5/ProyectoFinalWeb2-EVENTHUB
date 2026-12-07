// Envio de correos con la API HTTP de Resend (no necesita libreria extra).
export async function sendEmail({ to, subject, html, text }) {
  if (!process.env.RESEND_API_KEY) {
    console.log(`[Email sin RESEND_API_KEY] Para: ${to} | Asunto: ${subject}`);
    return { simulated: true };
  }

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM || 'EventHub <onboarding@resend.dev>',
      to,
      subject,
      html,
      text,
    }),
  });

  if (!res.ok) {
    throw new Error(`Resend respondio ${res.status}: ${await res.text()}`);
  }
  return res.json();
}
