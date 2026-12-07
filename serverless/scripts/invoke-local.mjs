// Ejecuta un handler en local con las variables de entorno de la terminal.
// Ejemplo: MONGODB_URI=... REPORTS_BUCKET=... REPORTS_API_KEY=abc node scripts/invoke-local.mjs generateReport <organizerId>
const [name, organizerId] = process.argv.slice(2);
if (!name) {
  console.error('Uso: node scripts/invoke-local.mjs <generateReport|dailyReports|health> [organizerId]');
  process.exit(1);
}

const { main } = await import(`../src/handlers/${name}.js`);
const event = {
  headers: { 'x-api-key': process.env.REPORTS_API_KEY },
  body: JSON.stringify({ organizerId }),
  source: 'local',
};

const result = await main(event, {});
console.log(JSON.stringify(result, null, 2));
process.exit(0);
