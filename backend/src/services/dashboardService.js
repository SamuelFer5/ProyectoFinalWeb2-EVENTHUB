const mongoose = require('mongoose');
const { Event } = require('../models/Event');
const { Reservation } = require('../models/Reservation');
const { User } = require('../models/User');
const { Review } = require('../models/Review');
const Category = require('../models/Category');

function toObjectId(id) {
  return new mongoose.Types.ObjectId(String(id));
}

function percent(part, total) {
  if (!total) return 0;
  return Math.round((part / total) * 1000) / 10;
}

// Convierte [{ _id: 'x', count: 2 }] en { x: 2 }.
function countsToObject(items, keys) {
  const result = {};
  for (const key of keys) result[key] = 0;
  for (const item of items) result[item._id] = item.count;
  return result;
}

async function getOrganizerDashboard(organizerId) {
  const organizer = toObjectId(organizerId);
  const now = new Date();
  const last30Days = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const [eventTotals] = await Event.aggregate([
    { $match: { organizer } },
    {
      $group: {
        _id: null,
        totalEvents: { $sum: 1 },
        activeEvents: {
          $sum: {
            $cond: [{ $and: [{ $eq: ['$status', 'published'] }, { $gt: ['$date', now] }] }, 1, 0],
          },
        },
        draftEvents: { $sum: { $cond: [{ $eq: ['$status', 'draft'] }, 1, 0] } },
        cancelledEvents: { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] } },
        totalCapacity: {
          $sum: { $cond: [{ $ne: ['$status', 'cancelled'] }, '$capacity', 0] },
        },
        availableSpots: {
          $sum: { $cond: [{ $ne: ['$status', 'cancelled'] }, '$availableSpots', 0] },
        },
      },
    },
  ]);

  // Reservaciones de los eventos del organizador (lookup contra events).
  const reservationsBase = [
    {
      $lookup: {
        from: 'events',
        localField: 'event',
        foreignField: '_id',
        as: 'eventInfo',
      },
    },
    { $unwind: '$eventInfo' },
    { $match: { 'eventInfo.organizer': organizer } },
  ];

  const [reservationTotals, reservationsByDay] = await Promise.all([
    Reservation.aggregate([
      ...reservationsBase,
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          spots: { $sum: '$quantity' },
          revenue: { $sum: '$total' },
        },
      },
    ]),
    Reservation.aggregate([
      ...reservationsBase,
      { $match: { status: 'confirmed', createdAt: { $gte: last30Days } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          reservations: { $sum: 1 },
          spots: { $sum: '$quantity' },
        },
      },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, date: '$_id', reservations: 1, spots: 1 } },
    ]),
  ]);

  const confirmed = reservationTotals.find((item) => item._id === 'confirmed') || {};
  const cancelled = reservationTotals.find((item) => item._id === 'cancelled') || {};

  const eventsOccupancy = await Event.find({ organizer, status: { $ne: 'cancelled' } })
    .sort({ date: 1 })
    .select('title date status capacity availableSpots averageRating');

  const totals = eventTotals || {
    totalEvents: 0,
    activeEvents: 0,
    draftEvents: 0,
    cancelledEvents: 0,
    totalCapacity: 0,
    availableSpots: 0,
  };
  const reservedSpots = totals.totalCapacity - totals.availableSpots;

  return {
    totals: {
      totalEvents: totals.totalEvents,
      activeEvents: totals.activeEvents,
      draftEvents: totals.draftEvents,
      cancelledEvents: totals.cancelledEvents,
      totalCapacity: totals.totalCapacity,
      availableSpots: totals.availableSpots,
      reservedSpots,
      occupancyRate: percent(reservedSpots, totals.totalCapacity),
      confirmedReservations: confirmed.count || 0,
      cancelledReservations: cancelled.count || 0,
      revenue: confirmed.revenue || 0,
    },
    upcomingEvents: eventsOccupancy
      .filter((event) => event.status === 'published' && event.date > now)
      .slice(0, 5)
      .map((event) => ({ id: event._id.toString(), title: event.title, date: event.date })),
    events: eventsOccupancy.map((event) => {
      const reserved = event.capacity - event.availableSpots;
      return {
        id: event._id.toString(),
        title: event.title,
        date: event.date,
        status: event.status,
        capacity: event.capacity,
        reserved,
        availableSpots: event.availableSpots,
        occupancyRate: percent(reserved, event.capacity),
        averageRating: event.averageRating,
      };
    }),
    reservationsByDay,
  };
}

async function getAdminDashboard() {
  const now = new Date();

  const [usersByRole, eventsByStatus, reservationsByStatus, topEvents, categories, hiddenReviews, totalReviews, upcoming] =
    await Promise.all([
      User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
      Event.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Reservation.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            spots: { $sum: '$quantity' },
            revenue: { $sum: '$total' },
          },
        },
      ]),
      Reservation.aggregate([
        { $match: { status: 'confirmed' } },
        { $group: { _id: '$event', spots: { $sum: '$quantity' }, reservations: { $sum: 1 } } },
        { $sort: { spots: -1 } },
        { $limit: 5 },
        { $lookup: { from: 'events', localField: '_id', foreignField: '_id', as: 'event' } },
        { $unwind: '$event' },
        {
          $project: {
            _id: 0,
            id: '$_id',
            title: '$event.title',
            date: '$event.date',
            spots: 1,
            reservations: 1,
          },
        },
      ]),
      Category.countDocuments(),
      Review.countDocuments({ isHidden: true }),
      Review.countDocuments(),
      Event.countDocuments({ status: 'published', date: { $gt: now } }),
    ]);

  const confirmed = reservationsByStatus.find((item) => item._id === 'confirmed') || {};

  return {
    users: countsToObject(usersByRole, ['admin', 'organizer', 'attendee']),
    events: {
      ...countsToObject(eventsByStatus, ['draft', 'published', 'cancelled', 'completed']),
      upcoming,
    },
    reservations: {
      ...countsToObject(reservationsByStatus, ['confirmed', 'cancelled']),
      reservedSpots: confirmed.spots || 0,
      revenue: confirmed.revenue || 0,
    },
    categories,
    reviews: { total: totalReviews, hidden: hiddenReviews },
    topEvents,
  };
}

module.exports = { getOrganizerDashboard, getAdminDashboard };
