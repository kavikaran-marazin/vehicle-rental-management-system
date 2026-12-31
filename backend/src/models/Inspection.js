import mongoose from "mongoose";

export const INSPECTION_TYPES = ["pickup", "return"];

const inspectionSchema = new mongoose.Schema(
  {
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: [true, "Booking ID is required"],
      index: true,
    },
    vehicleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vehicle",
      required: [true, "Vehicle ID is required"],
      index: true,
    },
    inspectorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Inspector ID is required"],
    },
    type: {
      type: String,
      enum: INSPECTION_TYPES,
      default: "return",
    },
    mileage: {
      type: Number,
      required: [true, "Mileage is required"],
      min: 0,
    },
    fuelLevel: {
      type: Number,
      required: [true, "Fuel level is required"],
      min: 0,
      max: 100,
    },
    conditionNotes: {
      type: String,
      trim: true,
      default: "",
    },
    damageReported: {
      type: Boolean,
      default: false,
    },
    damageDescription: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { timestamps: true }
);

const Inspection =
  mongoose.models.Inspection || mongoose.model("Inspection", inspectionSchema);

export default Inspection;