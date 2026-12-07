const { z } = require('zod');

const ticketIdParamSchema = {
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'ID invalido'),
  }),
};

const ticketCodeParamSchema = {
  params: z.object({
    code: z.string().uuid('Codigo de entrada invalido'),
  }),
};

module.exports = { ticketIdParamSchema, ticketCodeParamSchema };
