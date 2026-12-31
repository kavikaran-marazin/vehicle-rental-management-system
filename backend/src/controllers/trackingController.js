import sendResponse from "../utils/apiResponse.js";
import * as trackingService from "../services/trackingService.js";

export const getTrackingByBooking = async (req, res, next) => {
  try {
    const locations = await trackingService.getTrackingByBookingId(req.params.bookingId, req.user);
    return sendResponse(res, 200, "Tracking information retrieved successfully", locations);
  } catch (error) {
    return next(error);
  }
};

export const updateTrackingLocation = async (req, res, next) => {
  try {
    const entry = await trackingService.recordTrackingLocation(req.params.bookingId, req.body);
    return sendResponse(res, 201, "Tracking location recorded successfully", entry);
  } catch (error) {
    return next(error);
  }
};