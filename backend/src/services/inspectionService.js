import Inspection from "../models/Inspection.js";
import Booking from "../models/Booking.js";
import Vehicle from "../models/Vehicle.js";

const createHttpError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

export const createInspection = async (payload, inspectorId) => {
  const booking = await Booking.findById(payload.bookingId);
  if (!booking) {
    throw createHttpError(404, "Booking not found");
  }

  const vehicle = await Vehicle.findById(payload.vehicleId);
  if (!vehicle) {
    throw createHttpError(404, "Vehicle not found");
  }

  const inspection = await Inspection.create({
    bookingId: payload.bookingId,
    vehicleId: payload.vehicleId,
    inspectorId,
    type: payload.type || "return",
    mileage: payload.mileage,
    fuelLevel: payload.fuelLevel,
    conditionNotes: payload.conditionNotes || "",
    damageReported: Boolean(payload.damageReported),
    damageDescription: payload.damageDescription || "",
  });

  if (inspection.damageReported) {
    await Vehicle.findByIdAndUpdate(payload.vehicleId, { status: "maintenance" });
  }

  return inspection;
};

export const getInspectionsByBookingId = async (bookingId) => {
  return Inspection.find({ bookingId }).sort({ createdAt: -1 });
};
export const updateInspection = async (inspectionId, payload = {}) => {
  const inspection = await Inspection.findById(inspectionId);
  if (!inspection) throw createHttpError(404, "Inspection not found");

  const fields = ["type", "mileage", "fuelLevel", "conditionNotes", "damageReported", "damageDescription"];
  fields.forEach((field) => {
    if (payload[field] !== undefined) inspection[field] = payload[field];
  });
  await inspection.save();

  if (payload.damageReported !== undefined && inspection.damageReported) {
    await Vehicle.findByIdAndUpdate(inspection.vehicleId, { status: "maintenance" });
  }
  return inspection;
};

export const deleteInspection = async (inspectionId) => {
  const inspection = await Inspection.findByIdAndDelete(inspectionId);
  if (!inspection) throw createHttpError(404, "Inspection not found");
};