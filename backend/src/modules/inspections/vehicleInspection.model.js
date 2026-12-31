import mongoose from "mongoose";

const vehicleInspectionSchema = new mongoose.Schema({
  bookingId: { type: mongoose.Schema.Types.ObjectId, ref: "Booking", required: true, index: true },
  vehicleId: { type: mongoose.Schema.Types.ObjectId, ref: "Vehicle", required: true, index: true },
  inspectedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  inspectionType: { type: String, enum: ["pickup", "return"], default: "return" },
  condition: { type: String, enum: ["good", "minor_damage", "major_damage"], required: true },
  damageNotes: { type: String, trim: true },
  evidenceFiles: [{ type: String, trim: true }],
  inspectedAt: { type: Date, default: Date.now },
}, { timestamps: true });

export default mongoose.model("VehicleInspection", vehicleInspectionSchema);