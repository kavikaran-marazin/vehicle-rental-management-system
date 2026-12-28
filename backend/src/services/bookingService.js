import Booking from "../models/Booking.js";
import Vehicle from "../models/Vehicle.js";
import { emitToRoles, emitToUser, SOCKET_EVENTS } from "../config/socket.js";

const createHttpError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const isPrivilegedRole = (role) => role === "admin" || role === "staff";

const computeDays = (startDate, endDate) => {
  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.max(1, Math.ceil((endDate - startDate) / msPerDay));
};

const deriveBookingStatus = (items) => {
  const statuses = items.map((item) => item.status);
  if (statuses.every((s) => s === "returned")) return "returned";
  if (statuses.every((s) => s === "cancelled")) return "cancelled";
  if (statuses.every((s) => s === "rejected")) return "rejected";
  if (statuses.every((s) => s === "approved")) return "approved";
  if (statuses.some((s) => s === "approved")) return "partially_approved";
  return "pending";
};

export const createBooking = async (payload, requester) => {
  const customerId = requester._id?.toString() || requester.id;
  const items = [];
  let totalAmount = 0;

  for (const item of payload.bookingItems) {
    const startDate = new Date(item.startDate);
    const endDate = new Date(item.endDate);
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || endDate <= startDate) {
      throw createHttpError(400, "End date must be after start date");
    }

    const vehicle = await Vehicle.findById(item.vehicleId);
    if (!vehicle) {
      throw createHttpError(404, "Vehicle not found");
    }
    if (vehicle.status !== "available") {
      throw createHttpError(409, `Vehicle ${vehicle.registrationNumber} is not available`);
    }

    const overlapping = await Booking.findOne({
      status: { $in: ["pending", "approved", "partially_approved"] },
      bookingItems: {
        $elemMatch: {
          vehicleId: vehicle._id,
          status: { $in: ["pending", "approved"] },
          startDate: { $lt: endDate },
          endDate: { $gt: startDate },
        },
      },
    });

    if (overlapping) {
      throw createHttpError(409, `Vehicle ${vehicle.registrationNumber} is already booked for the selected dates`);
    }

    const days = computeDays(startDate, endDate);
    const subtotal = vehicle.rentalPrice * days;
    totalAmount += subtotal;

    items.push({
      vehicleId: vehicle._id,
      startDate,
      endDate,
      dailyRate: vehicle.rentalPrice,
      subtotal,
      status: "pending",
    });
  }

  const booking = await Booking.create({
    customerId,
    bookingItems: items,
    totalAmount,
    status: "pending",
  });

  emitToRoles(["admin", "staff"], SOCKET_EVENTS.NOTIFICATION_NEW, {
    type: "booking_created",
    bookingId: booking._id.toString(),
  });

  return booking;
};

export const getCustomerBookings = async (customerId) => {
  return Booking.find({ customerId }).sort({ createdAt: -1 });
};

export const getBookingById = async (bookingId, requester) => {
  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw createHttpError(404, "Booking not found");
  }

  const requesterId = requester._id?.toString() || requester.id;
  if (!isPrivilegedRole(requester.role) && booking.customerId.toString() !== requesterId) {
    throw createHttpError(403, "You are not authorized to view this booking");
  }

  return booking;
};

export const updateBookingItemStatus = async (bookingId, itemId, nextStatus) => {
  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw createHttpError(404, "Booking not found");
  }

  const item = booking.bookingItems.id(itemId);
  if (!item) {
    throw createHttpError(404, "Booking item not found");
  }

  if (item.status !== "pending") {
    throw createHttpError(400, `Cannot change booking item status from '${item.status}' to '${nextStatus}'`);
  }

  item.status = nextStatus;
  booking.status = deriveBookingStatus(booking.bookingItems);
  await booking.save();

  emitToUser(booking.customerId.toString(), SOCKET_EVENTS.BOOKING_STATUS_UPDATED, {
    bookingId: booking._id.toString(),
    itemId: item._id.toString(),
    itemStatus: item.status,
    status: booking.status,
  });

  return booking;
};

export const cancelBooking = async (bookingId, reason, requester) => {
  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw createHttpError(404, "Booking not found");
  }

  const requesterId = requester._id?.toString() || requester.id;
  if (!isPrivilegedRole(requester.role) && booking.customerId.toString() !== requesterId) {
    throw createHttpError(403, "You are not authorized to cancel this booking");
  }

  if (booking.status === "cancelled" || booking.status === "returned") {
    throw createHttpError(400, `Cannot cancel a booking that is already '${booking.status}'`);
  }

  for (const item of booking.bookingItems) {
    if (item.status === "pending" || item.status === "approved") {
      item.status = "cancelled";
    }
  }

  booking.status = "cancelled";
  booking.cancellationReason = reason || "";
  await booking.save();

  emitToUser(booking.customerId.toString(), SOCKET_EVENTS.BOOKING_STATUS_UPDATED, {
    bookingId: booking._id.toString(),
    status: booking.status,
  });

  return booking;
};

export const recordBookingReturn = async (bookingId) => {
  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw createHttpError(404, "Booking not found");
  }

  if (booking.status === "cancelled" || booking.status === "rejected" || booking.status === "returned") {
    throw createHttpError(400, `Cannot record return for a '${booking.status}' booking`);
  }

  for (const item of booking.bookingItems) {
    if (item.status === "approved" || item.status === "pending") {
      item.status = "returned";
      await Vehicle.findByIdAndUpdate(item.vehicleId, { status: "available" });
    }
  }

  booking.status = "returned";
  booking.returnedAt = new Date();
  await booking.save();

  emitToUser(booking.customerId.toString(), SOCKET_EVENTS.BOOKING_STATUS_UPDATED, {
    bookingId: booking._id.toString(),
    status: booking.status,
  });

  return booking;
};