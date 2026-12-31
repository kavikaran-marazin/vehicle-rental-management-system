import mongoose from "mongoose";

export const BOOKING_ITEM_STATUSES = [
  "pending",
  "approved",
  "rejected",
  "cancelled",
  "returned",
];

export const BOOKING_STATUSES = [
  "pending",
  "approved",
  "partially_approved",
  "rejected",
  "cancelled",
  "returned",
];

const bookingItemSchema = new mongoose.Schema({
  vehicleId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Vehicle",
    required: [true, "Vehicle ID is required"],
  },
  startDate: {
    type: Date,
    required: [true, "Start date is required"],
  },
  endDate: {
    type: Date,
    required: [true, "End date is required"],
  },
  dailyRate: {
    type: Number,
    required: true,
    min: 0,
  },
  subtotal: {
    type: Number,
    required: true,
    min: 0,
  },
  status: {
    type: String,
    enum: BOOKING_ITEM_STATUSES,
    default: "pending",
  },
});

const bookingSchema = new mongoose.Schema(
  {
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Customer ID is required"],
      index: true,
    },
    bookingItems: {
      type: [bookingItemSchema],
      validate: {
        validator: (items) => Array.isArray(items) && items.length > 0,
        message: "At least one booking item is required",
      },
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: BOOKING_STATUSES,
      default: "pending",
      index: true,
    },
    cancellationReason: {
      type: String,
      trim: true,
      default: "",
    },
    returnedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

const Booking = mongoose.models.Booking || mongoose.model("Booking", bookingSchema);

export default Booking;