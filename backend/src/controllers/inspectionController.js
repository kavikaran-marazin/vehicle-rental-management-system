import sendResponse from "../utils/apiResponse.js";
import * as inspectionService from "../services/inspectionService.js";

export const createInspection = async (req, res, next) => {
  try {
    const inspectorId = req.user._id?.toString() || req.user.id;
    const inspection = await inspectionService.createInspection(req.body, inspectorId);
    return sendResponse(res, 201, "Inspection created successfully", inspection);
  } catch (error) {
    return next(error);
  }
};

export const getInspectionsByBooking = async (req, res, next) => {
  try {
    const inspections = await inspectionService.getInspectionsByBookingId(req.params.bookingId);
    return sendResponse(res, 200, "Inspections retrieved successfully", inspections);
  } catch (error) {
    return next(error);
  }
};
export const updateInspection = async (req, res, next) => {
  try {
    const inspection = await inspectionService.updateInspection(req.params.id, req.body);
    return sendResponse(res, 200, "Inspection updated successfully", inspection);
  } catch (error) {
    return next(error);
  }
};

export const deleteInspection = async (req, res, next) => {
  try {
    await inspectionService.deleteInspection(req.params.id);
    return sendResponse(res, 200, "Inspection deleted successfully");
  } catch (error) {
    return next(error);
  }
};