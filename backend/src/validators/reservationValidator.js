const { z } = require('zod');
const { RESERVATION_STATUSES } = require('../models/Reservation');

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'ID invalido');

const createReservationSchema = {
  params: z.object({
    id: objectId,
  }),
  body: z.object({
    quantity: z
      .number({ error: 'La cantidad debe ser un numero' })
      .int('La cantidad debe ser un numero entero')
      .min(1, 'Debes reservar al menos 1 espacio')
      .max(10, 'Solo puedes reservar hasta 10 espacios por reservacion')
      .optional()
      .default(1),
  }),
};

const reservationIdParamSchema = {
  params: z.object({
    id: objectId,
  }),
};

const listReservationsQuerySchema = {
  query: z.object({
    status: z.enum(RESERVATION_STATUSES).optional(),
    event: objectId.optional(),
    page: z.string().optional(),
    limit: z.string().optional(),
  }),
};

const eventReservationsSchema = {
  params: z.object({
    id: objectId,
  }),
  query: listReservationsQuerySchema.query,
};

module.exports = {
  createReservationSchema,
  reservationIdParamSchema,
  listReservationsQuerySchema,
  eventReservationsSchema,
};
