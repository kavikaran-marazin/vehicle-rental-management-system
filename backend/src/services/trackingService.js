import Tracking from "../models/Tracking.js";
import Booking from "../models/Booking.js";
import { emitToRoles, emitToUser, SOCKET_EVENTS } from "../config/socket.js";

const createHttpError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const isPrivilegedRole = (role) => role === "admin" || role === "staff";

export const getTrackingByBookingId = async (bookingId, requester) => {
  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw createHttpError(404, "Booking not found");
  }

  const requesterId = requester._id?.toString() || requester.id;
  if (!isPrivilegedRole(requester.role) && booking.customerId.toString() !== requesterId) {
    throw createHttpError(403, "You are not authorised to view tracking for this booking");
  }

  return Tracking.find({ bookingId }).sort({ recordedAt: -1 });
};

export const recordTrackingLocation = async (bookingId, payload) => {
  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw createHttpError(404, "Booking not found");
  }

  const entry = await Tracking.create({
    bookingId,
    vehicleId: payload.vehicleId,
    latitude: payload.latitude,
    longitude: payload.longitude,
    speed: payload.speed ?? 0,
    heading: payload.heading ?? 0,
    recordedAt: payload.recordedAt ? new Date(payload.recordedAt) : new Date(),
  });

  const eventPayload = {
    bookingId: booking._id.toString(),
    vehicleId: entry.vehicleId.toString(),
    latitude: entry.latitude,
    longitude: entry.longitude,
    speed: entry.speed,
    heading: entry.heading,
    recordedAt: entry.recordedAt,
  };

  emitToUser(booking.customerId.toString(), SOCKET_EVENTS.TRACKING_LOCATION_UPDATED, eventPayload);
  emitToRoles(["admin", "staff"], SOCKET_EVENTS.TRACKING_LOCATION_UPDATED, eventPayload);

  return entry;
};