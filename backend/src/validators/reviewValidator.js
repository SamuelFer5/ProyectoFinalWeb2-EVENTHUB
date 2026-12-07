const { z } = require('zod');

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'ID invalido');

const rating = z
  .number({ error: 'La calificacion debe ser un numero' })
  .int('La calificacion debe ser un numero entero')
  .min(1, 'La calificacion minima es 1')
  .max(5, 'La calificacion maxima es 5');

const comment = z.string().trim().max(1000, 'El comentario no puede superar los 1000 caracteres');

const eventReviewsSchema = {
  params: z.object({ id: objectId }),
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
  }),
};

const createReviewSchema = {
  params: z.object({ id: objectId }),
  body: z.object({
    rating,
    comment: comment.optional().default(''),
  }),
};

const updateReviewSchema = {
  params: z.object({ id: objectId }),
  body: z
    .object({
      rating: rating.optional(),
      comment: comment.optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'Debes enviar al menos un campo para actualizar',
    }),
};

const reviewIdParamSchema = {
  params: z.object({ id: objectId }),
};

const moderateReviewSchema = {
  params: z.object({ id: objectId }),
  body: z.object({
    isHidden: z.boolean({ error: 'isHidden debe ser verdadero o falso' }),
  }),
};

const listReviewsQuerySchema = {
  query: z.object({
    hidden: z.enum(['true', 'false']).optional(),
    page: z.string().optional(),
    limit: z.string().optional(),
  }),
};

module.exports = {
  eventReviewsSchema,
  createReviewSchema,
  updateReviewSchema,
  reviewIdParamSchema,
  moderateReviewSchema,
  listReviewsQuerySchema,
};
