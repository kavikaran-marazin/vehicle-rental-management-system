import mongoose from "mongoose";

export const MAINTENANCE_STATUSES = [
  "scheduled",
  "in_progress",
  "completed",
  "cancelled",
];

const maintenanceSchema = new mongoose.Schema(
  {
    vehicleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vehicle",
      required: [true, "Vehicle ID is required"],
      index: true,
    },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Reporter ID is required"],
    },
    title: {
      type: String,
      required: [true, "Maintenance title is required"],
      trim: true,
      maxlength: 150,
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    cost: {
      type: Number,
      min: 0,
      default: 0,
    },
    status: {
      type: String,
      enum: MAINTENANCE_STATUSES,
      default: "scheduled",
      index: true,
    },
    scheduledDate: {
      type: Date,
      default: null,
    },
    completedDate: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

const Maintenance =
  mongoose.models.Maintenance || mongoose.model("Maintenance", maintenanceSchema);

export default Maintenance;