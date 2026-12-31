import VehicleInspection from "./vehicleInspection.model.js";

const send = (res, code, message, data = null) =>
  res.status(code).json({ success: code < 400, message, data });

const handle = (fn) => async (req, res, next) => {
  try {
    await fn(req, res);
  } catch (error) {
    if (error.name === "ValidationError" || error.name === "CastError") {
      return send(res, 400, error.message);
    }
    next(error);
  }
};

// Take only the fields a user is allowed to change
const pick = (body = {}) => {
  const allowed = ["inspectionType", "condition", "damageNotes", "evidenceFiles"];
  return Object.fromEntries(Object.entries(body).filter(([key]) => allowed.includes(key)));
};

// CREATE
export const createInspection = handle(async (req, res) => {
  const { bookingId, vehicleId } = req.body;
  const inspection = await VehicleInspection.create({
    ...pick(req.body), bookingId, vehicleId, inspectedBy: req.user._id,
  });
  send(res, 201, "Inspection recorded", inspection);
});

// READ
export const getInspections = handle(async (req, res) => {
  send(res, 200, "Inspections found", await VehicleInspection.find().sort({ inspectedAt: -1 }));
});

// UPDATE
export const updateInspection = handle(async (req, res) => {
  const inspection = await VehicleInspection.findByIdAndUpdate(
    req.params.id, pick(req.body), { new: true, runValidators: true },
  );
  if (!inspection) return send(res, 404, "Inspection not found");
  send(res, 200, "Inspection updated", inspection);
});

// DELETE
export const deleteInspection = handle(async (req, res) => {
  const inspection = await VehicleInspection.findByIdAndDelete(req.params.id);
  if (!inspection) return send(res, 404, "Inspection not found");
  send(res, 200, "Inspection deleted");
});