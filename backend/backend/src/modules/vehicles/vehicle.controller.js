import Vehicle from "./Vehicle.js";
import sendResponse from "../../utils/apiResponse.js";

const createError = (message, statusCode) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};

export const addVehicle = async (req, res, next) => {
    try {
        const vehicle = await Vehicle.create(req.body);
        return sendResponse(res, 201, "Vehicle created successfully", vehicle);
    } catch (error) {
        next(error);
    }
};

export const getAllVehicles = async (req, res, next) => {
    try {
        const filter = {};

        const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

        if (req.query.search) {
            const searchRegex = new RegExp(escapeRegex(req.query.search), "i");
            filter.$or = [
                { make: searchRegex },
                { model: searchRegex }
            ];
        }

        if (req.query.make) {
            filter.make = new RegExp(escapeRegex(req.query.make), "i");
        }

        if (req.query.model) {
            filter.model = new RegExp(escapeRegex(req.query.model), "i");
        }

        if (req.query.category) {
            filter.category = req.query.category;
        }

        if (req.query.transmission) {
            filter.transmission = req.query.transmission;
        }

        if (req.query.fuelType) {
            filter.fuelType = req.query.fuelType;
        }

        if (req.query.status) {
            filter.status = req.query.status;
        }

        const vehicles = await Vehicle.find(filter).sort({ createdAt: -1 });
        return sendResponse(res, 200, "Vehicles retrieved successfully", vehicles);
    } catch (error) {
        next(error);
    }
};

export const getVehicleById = async (req, res, next) => {
    try {
        const vehicle = await Vehicle.findById(req.params.id);

        if (!vehicle) {
            throw createError("Vehicle not found", 404);
        }

        return sendResponse(res, 200, "Vehicle retrieved successfully", vehicle);
    } catch (error) {
        next(error);
    }
};

export const updateVehicle = async (req, res, next) => {
    try {
        const vehicle = await Vehicle.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        if (!vehicle) {
            throw createError("Vehicle not found", 404);
        }

        return sendResponse(res, 200, "Vehicle updated successfully", vehicle);
    } catch (error) {
        next(error);
    }
};

export const deleteVehicle = async (req, res, next) => {
    try {
        const vehicle = await Vehicle.findByIdAndUpdate(
            req.params.id,
            { status: "inactive" },
            { new: true, runValidators: true }
        );

        if (!vehicle) {
            throw createError("Vehicle not found", 404);
        }

        return sendResponse(res, 200, "Vehicle deactivated successfully", vehicle);
    } catch (error) {
        next(error);
    }
};
