const ticketService = require('../services/ticketService');

async function listMyTickets(req, res) {
  const tickets = await ticketService.listMyTickets(req.user);
  res.json({ data: tickets });
}

async function getMyTicket(req, res) {
  const ticket = await ticketService.getMyTicket(req.params.id, req.user);
  res.json({ data: ticket });
}

async function verifyTicket(req, res) {
  const ticket = await ticketService.verifyTicket(req.params.code, req.user);
  res.json({ data: ticket });
}

async function checkInTicket(req, res) {
  const ticket = await ticketService.checkInTicket(req.params.code, req.user);
  res.json({ data: ticket });
}

module.exports = { listMyTickets, getMyTicket, verifyTicket, checkInTicket };
