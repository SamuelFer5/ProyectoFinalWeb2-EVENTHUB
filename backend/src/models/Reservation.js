const { Schema, model } = require('mongoose');

const RESERVATION_STATUSES = ['confirmed', 'cancelled'];

const reservationSchema = new Schema(
  {
    event: {
      type: Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true,
    },
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      max: 10,
    },
    unitPrice: {
      type: Number,
      default: 0,
      min: 0,
    },
    total: {
      type: Number,
      default: 0,
      min: 0,
    },
    status: {
      type: String,
      enum: RESERVATION_STATUSES,
      default: 'confirmed',
    },
    cancelledAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Un usuario solo puede tener una reservacion activa por evento.
reservationSchema.index(
  { event: 1, user: 1 },
  { unique: true, partialFilterExpression: { status: 'confirmed' } }
);
reservationSchema.index({ user: 1, createdAt: -1 });

const Reservation = model('Reservation', reservationSchema);

module.exports = { Reservation, RESERVATION_STATUSES };
