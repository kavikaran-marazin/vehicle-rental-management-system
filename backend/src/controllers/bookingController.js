import sendResponse from "../utils/apiResponse.js";
import * as bookingService from "../services/bookingService.js";

export const createBooking = async (req, res, next) => {
  try {
    const booking = await bookingService.createBooking(req.body, req.user);
    return sendResponse(res, 201, "Booking created successfully", booking);
  } catch (error) {
    return next(error);
  }
};

export const getMyBookings = async (req, res, next) => {
  try {
    const userId = req.user._id?.toString() || req.user.id;
    const bookings = await bookingService.getCustomerBookings(userId);
    return sendResponse(res, 200, "Bookings retrieved successfully", bookings);
  } catch (error) {
    return next(error);
  }
};

export const getBookingById = async (req, res, next) => {
  try {
    const booking = await bookingService.getBookingById(req.params.id, req.user);
    return sendResponse(res, 200, "Booking retrieved successfully", booking);
  } catch (error) {
    return next(error);
  }
};

export const updateBookingItemStatus = async (req, res, next) => {
  try {
    const booking = await bookingService.updateBookingItemStatus(
      req.params.id,
      req.params.itemId,
      req.body.status
    );
    return sendResponse(res, 200, "Booking item status updated successfully", booking);
  } catch (error) {
    return next(error);
  }
};

export const cancelBooking = async (req, res, next) => {
  try {
    const booking = await bookingService.cancelBooking(
      req.params.id,
      req.body?.reason,
      req.user
    );
    return sendResponse(res, 200, "Booking cancelled successfully", booking);
  } catch (error) {
    return next(error);
  }
};

export const returnBooking = async (req, res, next) => {
  try {
    const booking = await bookingService.recordBookingReturn(req.params.id);
    return sendResponse(res, 200, "Vehicle return recorded successfully", booking);
  } catch (error) {
    return next(error);
  }
};