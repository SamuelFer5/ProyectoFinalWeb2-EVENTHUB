const reportService = require('../services/reportService');

async function requestReport(req, res) {
  const data = await reportService.requestReport(req.user);
  res.status(201).json({ data });
}

async function listReports(req, res) {
  const result = await reportService.listReports(req.user, req.validated?.query || {});
  res.json(result);
}

async function downloadReport(req, res) {
  const data = await reportService.getDownloadUrl(req.params.id, req.user);
  res.json({ data });
}

module.exports = { requestReport, listReports, downloadReport };
