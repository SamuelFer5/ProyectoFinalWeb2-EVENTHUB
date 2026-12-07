const { Schema, model } = require('mongoose');

// Los documentos de esta coleccion los crea la funcion Lambda de reportes.
const reportSchema = new Schema(
  {
    organizer: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['manual', 'daily'],
      default: 'manual',
    },
    format: {
      type: String,
      default: 'csv',
    },
    key: {
      type: String,
      required: true,
    },
    eventsCount: {
      type: Number,
      default: 0,
    },
    reservationsCount: {
      type: Number,
      default: 0,
    },
    spotsReserved: {
      type: Number,
      default: 0,
    },
    revenue: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
    collection: 'reports',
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

const Report = model('Report', reportSchema);

module.exports = { Report };
