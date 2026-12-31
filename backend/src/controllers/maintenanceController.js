import sendResponse from "../utils/apiResponse.js";
import * as maintenanceService from "../services/maintenanceService.js";

export const createMaintenance = async (req, res, next) => {
  try {
    const reporterId = req.user._id?.toString() || req.user.id;
    const record = await maintenanceService.createMaintenanceRecord(req.body, reporterId);
    return sendResponse(res, 201, "Maintenance record created successfully", record);
  } catch (error) {
    return next(error);
  }
};

export const listMaintenance = async (req, res, next) => {
  try {
    const records = await maintenanceService.listMaintenanceRecords(req.query);
    return sendResponse(res, 200, "Maintenance records retrieved successfully", records);
  } catch (error) {
    return next(error);
  }
};

export const updateMaintenance = async (req, res, next) => {
  try {
    const record = await maintenanceService.updateMaintenanceRecord(req.params.id, req.body);
    return sendResponse(res, 200, "Maintenance record updated successfully", record);
  } catch (error) {
    return next(error);
  }
};