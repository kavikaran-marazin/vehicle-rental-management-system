import mongoose from 'mongoose';
import Booking from './booking.model.js';
import Vehicle from '../vehicles/Vehicle.js';
import sendResponse from '../../utils/apiResponse.js';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const BLOCKED = ['maintenance', 'inactive'];

function fail(status, message) {
  const error = new Error(message);
  error.statusCode = status;
  return error;
}

let queue = Promise.resolve();
function oneAtATime(task) {
  const result = queue.then(task);
  queue = result.catch(() => {});
  return result;
}

export function updateSummary(booking) {
  const has = (s) => booking.bookingItems.some((i) => i.itemStatus === s);
  if (has('pending')) booking.overallStatus = 'pending';
  else if (has('approved')) {
    booking.overallStatus = has('rejected') || has('expired') ? 'partially_approved' : 'approved';
  } else {
    booking.overallStatus = ['completed', 'cancelled', 'rejected', 'expired'].find(has);
  }
  booking.totalAmount = booking.bookingItems
    .filter((i) => ['pending', 'approved', 'completed'].includes(i.itemStatus))
    .reduce((total, i) => total + i.price, 0);
}

async function expireHolds() {
  const now = new Date();
  const bookings = await Booking.find({
    bookingItems: { $elemMatch: { itemStatus: 'pending', holdExpiresAt: { $lte: now } } },
  });
  for (const booking of bookings) {
    booking.bookingItems.forEach((item) => {
      if (item.itemStatus === 'pending' && item.holdExpiresAt <= now) {
        item.itemStatus = 'expired';
        item.holdExpiresAt = null;
      }
    });
    updateSummary(booking);
    await booking.save();
  }
}

async function isAvailable(vehicleId, startDate, endDate, ignoreBookingId) {
  const filter = {
    bookingItems: {
      $elemMatch: {
        vehicleId,
        itemStatus: { $in: ['pending', 'approved'] },
        startDate: { $lt: endDate },
        endDate: { $gt: startDate },
      },
    },
  };
  if (ignoreBookingId) filter._id = { $ne: ignoreBookingId };
  return !(await Booking.exists(filter));
}

async function findBooking(req) {
  if (!mongoose.isValidObjectId(req.params.id)) throw fail(400, 'Invalid booking id');
  await expireHolds();
  const booking = await Booking.findById(req.params.id);
  const isOwner = booking && String(booking.customerId) === String(req.user._id);
  if (!booking || (req.user.role === 'customer' && !isOwner)) throw fail(404, 'Booking not found');
  return booking;
}

function readItems(body) {
  const list = body && body.bookingItems;
  if (!Array.isArray(list) || list.length === 0 || list.length > 10) {
    throw fail(400, 'Send 1 to 10 booking items');
  }
  const items = list.map((entry) => {
    const { vehicleId } = entry || {};
    const startDate = new Date((entry || {}).startDate);
    const endDate = new Date((entry || {}).endDate);
    if (!mongoose.isValidObjectId(vehicleId)) throw fail(400, 'Invalid vehicle id');
    if (!(startDate < endDate)) throw fail(400, 'Start date must be before end date');
    if (startDate < new Date()) throw fail(400, 'Start date cannot be in the past');
    return { vehicleId: String(vehicleId), startDate, endDate };
  });
  items.forEach((a, i) => {
    const clash = items.some(
      (b, j) => j > i && a.vehicleId === b.vehicleId && a.startDate < b.endDate && a.endDate > b.startDate
    );
    if (clash) throw fail(400, 'Same vehicle is requested twice for these dates');
  });
  return items;
}

async function createBooking(req) {
  const customerId = req.user._id;
  const requested = readItems(req.body);
  await expireHolds();

  const overdue = await Booking.exists({
    customerId,
    bookingItems: { $elemMatch: { itemStatus: 'approved', endDate: { $lt: new Date() } } },
  });
  if (overdue) throw fail(403, 'Please return your overdue vehicle first');

  const items = [];
  for (const item of requested) {
    const vehicle = await Vehicle.findById(item.vehicleId);
    if (!vehicle) throw fail(404, 'Vehicle not found');

    const free =
      !BLOCKED.includes(vehicle.status) &&
      (await isAvailable(item.vehicleId, item.startDate, item.endDate));
    const days = Math.ceil((item.endDate - item.startDate) / DAY);

    items.push({
      ...item,
      itemStatus: free ? 'pending' : 'rejected',
      price: free ? days * vehicle.rentalPrice : 0,
      holdExpiresAt: free ? new Date(Date.now() + 24 * HOUR) : null,
    });
  }
  if (items.every((i) => i.itemStatus === 'rejected')) {
    throw fail(409, 'None of the vehicles are available');
  }

  const booking = new Booking({ customerId, bookingItems: items });
  updateSummary(booking);
  return booking.save();
}

async function getMyBookings(req) {
  await expireHolds();
  return Booking.find({ customerId: req.user._id }).sort({ createdAt: -1 });
}

async function getAllBookings() {
  await expireHolds();
  return Booking.find().sort({ createdAt: -1 });
}

async function updateItemStatus(req) {
  const status = req.body && req.body.status;
  if (!['approved', 'rejected'].includes(status)) throw fail(400, 'Status must be approved or rejected');

  const booking = await findBooking(req);
  const item = booking.bookingItems.id(req.params.itemId);
  if (!item) throw fail(404, 'Booking item not found');
  if (item.itemStatus !== 'pending') throw fail(409, 'Only pending items can be changed');

  if (status === 'approved') {
    const vehicle = await Vehicle.findById(item.vehicleId);
    const free =
      vehicle &&
      !BLOCKED.includes(vehicle.status) &&
      (await isAvailable(item.vehicleId, item.startDate, item.endDate, booking._id));
    if (!free) throw fail(409, 'Vehicle is no longer available');
  }

  item.itemStatus = status;
  item.holdExpiresAt = null;
  updateSummary(booking);
  return booking.save();
}

async function cancelBooking(req) {
  const booking = await findBooking(req);
  const open = booking.bookingItems.filter((i) => ['pending', 'approved'].includes(i.itemStatus));
  if (open.length === 0) throw fail(409, 'Nothing to cancel');
  if (open.some((i) => i.itemStatus === 'approved' && i.startDate <= new Date())) {
    throw fail(409, 'A started rental cannot be cancelled');
  }
  open.forEach((i) => {
    i.itemStatus = 'cancelled';
    i.holdExpiresAt = null;
  });
  updateSummary(booking);
  return booking.save();
}

async function updateItemDates(req) {
  const booking = await findBooking(req);
  const item = booking.bookingItems.id(req.params.itemId);
  if (!item) throw fail(404, 'Booking item not found');
  if (item.itemStatus !== 'pending') throw fail(409, 'Only pending items can be changed');

  const [changes] = readItems({ bookingItems: [{ ...req.body, vehicleId: item.vehicleId }] });
  const { startDate, endDate } = changes;

  const clash = booking.bookingItems.some(
    (other) =>
      other.id !== item.id &&
      String(other.vehicleId) === String(item.vehicleId) &&
      ['pending', 'approved'].includes(other.itemStatus) &&
      other.startDate < endDate &&
      other.endDate > startDate
  );
  const vehicle = await Vehicle.findById(item.vehicleId);
  if (
    clash ||
    !vehicle ||
    BLOCKED.includes(vehicle.status) ||
    !(await isAvailable(item.vehicleId, startDate, endDate, booking._id))
  ) {
    throw fail(409, 'Vehicle is not available for these dates');
  }

  item.startDate = startDate;
  item.endDate = endDate;
  item.price = Math.ceil((endDate - startDate) / DAY) * vehicle.rentalPrice;
  updateSummary(booking);
  return booking.save();
}

async function deleteBooking(req) {
  const booking = await findBooking(req);
  if (!['cancelled', 'rejected', 'expired'].includes(booking.overallStatus)) {
    throw fail(409, 'Only cancelled, rejected or expired bookings can be deleted');
  }
  await booking.deleteOne();
  return booking;
}

const handle = (action, message, code = 200) => async (req, res) => {
  let data;
  try {
    data = await oneAtATime(() => action(req));
  } catch (error) {
    if (error.name === 'VersionError') throw fail(409, 'Booking changed, please try again');
    throw error;
  }
  const io = req.app.get('io');
  if (io && req.method !== 'GET') {
    io.to(`user:${data.customerId}`).emit('booking:statusUpdated', data);
  }
  return sendResponse(res, code, message, data);
};

export const create = handle(createBooking, 'Booking created', 201);
export const mine = handle(getMyBookings, 'Bookings found');
export const all = handle(getAllBookings, 'Bookings found');
export const one = handle(findBooking, 'Booking found');
export const itemStatus = handle(updateItemStatus, 'Booking item updated');
export const cancel = handle(cancelBooking, 'Booking cancelled');
export const editDates = handle(updateItemDates, 'Booking dates updated');
export const remove = handle(deleteBooking, 'Booking deleted');