import Maintenance from "../models/Maintenance.js";
import Vehicle from "../models/Vehicle.js";

const createHttpError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

export const createMaintenanceRecord = async (payload, reporterId) => {
  const vehicle = await Vehicle.findById(payload.vehicleId);
  if (!vehicle) {
    throw createHttpError(404, "Vehicle not found");
  }

  const record = await Maintenance.create({
    vehicleId: payload.vehicleId,
    reportedBy: reporterId,
    title: payload.title,
    description: payload.description || "",
    cost: payload.cost ?? 0,
    status: payload.status || "scheduled",
    scheduledDate: payload.scheduledDate || null,
  });

  if (record.status === "in_progress") {
    await Vehicle.findByIdAndUpdate(payload.vehicleId, { status: "maintenance" });
  }

  return record;
};

export const listMaintenanceRecords = async (filters = {}) => {
  const query = {};
  if (filters.vehicleId) query.vehicleId = filters.vehicleId;
  if (filters.status) query.status = filters.status;
  return Maintenance.find(query).sort({ createdAt: -1 });
};

export const updateMaintenanceRecord = async (id, payload) => {
  const record = await Maintenance.findById(id);
  if (!record) {
    throw createHttpError(404, "Maintenance record not found");
  }

  if (payload.title !== undefined) record.title = payload.title;
  if (payload.description !== undefined) record.description = payload.description;
  if (payload.cost !== undefined) record.cost = payload.cost;
  if (payload.scheduledDate !== undefined) record.scheduledDate = payload.scheduledDate;
  if (payload.status !== undefined) {
    record.status = payload.status;
    if (payload.status === "completed" && !record.completedDate) {
      record.completedDate = new Date();
      await Vehicle.findByIdAndUpdate(record.vehicleId, { status: "available" });
    } else if (payload.status === "in_progress") {
      await Vehicle.findByIdAndUpdate(record.vehicleId, { status: "maintenance" });
    }
  }

  await record.save();
  return record;
};