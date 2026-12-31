import Vehicle from "../models/Vehicle.js";

const createHttpError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const createVehicle = async (payload) => {
  return Vehicle.create(payload);
};

export const listVehicles = async (queryParams = {}) => {
  const filter = {};

  if (queryParams.search) {
    const searchRegex = new RegExp(escapeRegex(queryParams.search), "i");
    filter.$or = [{ make: searchRegex }, { model: searchRegex }];
  }

  if (queryParams.make) {
    filter.make = new RegExp(escapeRegex(queryParams.make), "i");
  }

  if (queryParams.model) {
    filter.model = new RegExp(escapeRegex(queryParams.model), "i");
  }

  if (queryParams.category) {
    filter.category = queryParams.category;
  }

  if (queryParams.transmission) {
    filter.transmission = queryParams.transmission;
  }

  if (queryParams.fuelType) {
    filter.fuelType = queryParams.fuelType;
  }

  if (queryParams.status) {
    filter.status = queryParams.status;
  }

  return Vehicle.find(filter).sort({ createdAt: -1 });
};

export const getVehicleById = async (id) => {
  const vehicle = await Vehicle.findById(id);
  if (!vehicle) {
    throw createHttpError("Vehicle not found", 404);
  }
  return vehicle;
};

export const updateVehicleById = async (id, payload) => {
  const vehicle = await Vehicle.findByIdAndUpdate(id, payload, {
    new: true,
    runValidators: true,
  });
  if (!vehicle) {
    throw createHttpError("Vehicle not found", 404);
  }
  return vehicle;
};

export const deactivateVehicleById = async (id) => {
  const vehicle = await Vehicle.findByIdAndUpdate(
    id,
    { status: "inactive" },
    { new: true, runValidators: true }
  );
  if (!vehicle) {
    throw createHttpError("Vehicle not found", 404);
  }
  return vehicle;
};