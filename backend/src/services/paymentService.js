import crypto from "crypto";
import mongoose from "mongoose";
import Payment, { ALLOWED_STATUS_TRANSITIONS } from "../models/Payment.js";

const createHttpError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const isPrivilegedRole = (role) => role === "admin" || role === "staff";

const generateTransactionReference = () => {
  return `PAY-${Date.now()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
};

/**
 * Verifies booking existence and ownership when the Booking model is registered.
 * Falls back gracefully during parallel development before Booking module is merged.
 */
const verifyBookingIfAvailable = async (bookingId, requester) => {
  const BookingModel = mongoose.models.Booking;
  if (!BookingModel) {
    return null;
  }

  const booking = await BookingModel.findById(bookingId);
  if (!booking) {
    throw createHttpError(404, "Booking not found");
  }

  if (
    !isPrivilegedRole(requester.role) &&
    booking.customerId &&
    booking.customerId.toString() !== requester.id
  ) {
    throw createHttpError(403, "You are not authorized to access payments for this booking");
  }

  return booking;
};

export const createPayment = async (payload, requester) => {
  const {
    bookingId,
    amount,
    currency = "LKR",
    paymentMethod,
    paymentStatus = "pending",
    transactionReference
  } = payload;

  const customerId =
    isPrivilegedRole(requester.role) && payload.customerId
      ? payload.customerId
      : requester.id;

  await verifyBookingIfAvailable(bookingId, requester);

  const payment = await Payment.create({
    bookingId,
    customerId,
    amount,
    currency,
    paymentMethod,
    paymentStatus,
    transactionReference: transactionReference || generateTransactionReference(),
    paidAt: paymentStatus === "completed" ? new Date() : null
  });

  return payment;
};

export const getPaymentsByBookingId = async (bookingId, requester) => {
  await verifyBookingIfAvailable(bookingId, requester);

  const query = { bookingId };
  if (!isPrivilegedRole(requester.role)) {
    query.customerId = requester.id;
  }

  return Payment.find(query).sort({ createdAt: -1 });
};

export const getCustomerPayments = async (customerId) => {
  return Payment.find({ customerId }).sort({ createdAt: -1 });
};

export const listAllPayments = async (filters = {}) => {
  const query = {};
  if (filters.paymentStatus) {
    query.paymentStatus = filters.paymentStatus.toLowerCase();
  }
  if (filters.bookingId) {
    query.bookingId = filters.bookingId;
  }
  return Payment.find(query).sort({ createdAt: -1 });
};

export const getPaymentById = async (paymentId, requester) => {
  const payment = await Payment.findById(paymentId);
  if (!payment) {
    throw createHttpError(404, "Payment not found");
  }

  if (
    !isPrivilegedRole(requester.role) &&
    payment.customerId.toString() !== requester.id
  ) {
    throw createHttpError(403, "You are not authorized to view this payment");
  }

  return payment;
};

export const updatePaymentStatus = async (paymentId, nextStatus) => {
  const payment = await Payment.findById(paymentId);
  if (!payment) {
    throw createHttpError(404, "Payment not found");
  }

  const normalizedNext = nextStatus.toLowerCase();
  const allowedNext = ALLOWED_STATUS_TRANSITIONS[payment.paymentStatus] || [];

  if (!allowedNext.includes(normalizedNext)) {
    throw createHttpError(
      400,
      `Invalid payment status transition from '${payment.paymentStatus}' to '${normalizedNext}'`
    );
  }

  payment.paymentStatus = normalizedNext;
  if (normalizedNext === "completed" && !payment.paidAt) {
    payment.paidAt = new Date();
  }

  await payment.save();
  return payment;
};
