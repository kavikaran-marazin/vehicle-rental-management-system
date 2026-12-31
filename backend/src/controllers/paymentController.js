import sendResponse from "../utils/apiResponse.js";
import * as paymentService from "../services/paymentService.js";

export const createPayment = async (req, res, next) => {
  try {
    const payment = await paymentService.createPayment(req.body, req.user);
    return sendResponse(res, 201, "Payment recorded successfully", payment);
  } catch (error) {
    return next(error);
  }
};

export const getPaymentsByBooking = async (req, res, next) => {
  try {
    const payments = await paymentService.getPaymentsByBookingId(
      req.params.bookingId,
      req.user
    );
    return sendResponse(res, 200, "Booking payments retrieved successfully", payments);
  } catch (error) {
    return next(error);
  }
};

export const getMyPayments = async (req, res, next) => {
  try {
    const payments = await paymentService.getCustomerPayments(req.user.id);
    return sendResponse(res, 200, "Customer payments retrieved successfully", payments);
  } catch (error) {
    return next(error);
  }
};

export const listPayments = async (req, res, next) => {
  try {
    const payments = await paymentService.listAllPayments(req.query);
    return sendResponse(res, 200, "Payments retrieved successfully", payments);
  } catch (error) {
    return next(error);
  }
};

export const getPaymentById = async (req, res, next) => {
  try {
    const payment = await paymentService.getPaymentById(req.params.id, req.user);
    return sendResponse(res, 200, "Payment retrieved successfully", payment);
  } catch (error) {
    return next(error);
  }
};

export const updatePaymentStatus = async (req, res, next) => {
  try {
    const payment = await paymentService.updatePaymentStatus(
      req.params.id,
      req.body.paymentStatus
    );
    return sendResponse(res, 200, "Payment status updated successfully", payment);
  } catch (error) {
    return next(error);
  }
};
