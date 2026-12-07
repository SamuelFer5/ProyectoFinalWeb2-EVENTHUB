const dashboardService = require('../services/dashboardService');

async function getOrganizerDashboard(req, res) {
  const data = await dashboardService.getOrganizerDashboard(req.user._id);
  res.json({ data });
}

async function getAdminDashboard(req, res) {
  const data = await dashboardService.getAdminDashboard();
  res.json({ data });
}

module.exports = { getOrganizerDashboard, getAdminDashboard };
