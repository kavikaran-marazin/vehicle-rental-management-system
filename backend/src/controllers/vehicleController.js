import sendResponse from "../utils/apiResponse.js";
import * as vehicleService from "../services/vehicleService.js";

export const addVehicle = async (req, res, next) => {
  try {
    const vehicle = await vehicleService.createVehicle(req.body);
    return sendResponse(res, 201, "Vehicle created successfully", vehicle);
  } catch (error) {
    return next(error);
  }
};

export const getAllVehicles = async (req, res, next) => {
  try {
    const vehicles = await vehicleService.listVehicles(req.query);
    return sendResponse(res, 200, "Vehicles retrieved successfully", vehicles);
  } catch (error) {
    return next(error);
  }
};

export const getVehicleById = async (req, res, next) => {
  try {
    const vehicle = await vehicleService.getVehicleById(req.params.id);
    return sendResponse(res, 200, "Vehicle retrieved successfully", vehicle);
  } catch (error) {
    return next(error);
  }
};

export const updateVehicle = async (req, res, next) => {
  try {
    const vehicle = await vehicleService.updateVehicleById(req.params.id, req.body);
    return sendResponse(res, 200, "Vehicle updated successfully", vehicle);
  } catch (error) {
    return next(error);
  }
};

export const deleteVehicle = async (req, res, next) => {
  try {
    const vehicle = await vehicleService.deactivateVehicleById(req.params.id);
    return sendResponse(res, 200, "Vehicle deactivated successfully", vehicle);
  } catch (error) {
    return next(error);
  }
};