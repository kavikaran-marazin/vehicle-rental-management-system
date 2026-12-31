import mongoose from "mongoose";

export const SUPPORTED_CURRENCIES = ["LKR", "USD"];

export const PAYMENT_METHODS = ["card", "cash", "bank_transfer"];

export const PAYMENT_STATUSES = ["pending", "completed", "failed", "refunded"];

export const ALLOWED_STATUS_TRANSITIONS = {
  pending: ["completed", "failed"],
  completed: ["refunded"],
  failed: ["pending"],
  refunded: []
};

const paymentSchema = new mongoose.Schema(
  {
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: [true, "Booking ID is required"],
      index: true
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Customer ID is required"],
      index: true
    },
    amount: {
      type: Number,
      required: [true, "Payment amount is required"],
      min: [0.01, "Payment amount must be greater than 0"]
    },
    currency: {
      type: String,
      required: [true, "Currency is required"],
      uppercase: true,
      trim: true,
      enum: {
        values: SUPPORTED_CURRENCIES,
        message: `Currency must be one of: ${SUPPORTED_CURRENCIES.join(", ")}`
      },
      default: "LKR"
    },
    paymentMethod: {
      type: String,
      required: [true, "Payment method is required"],
      lowercase: true,
      trim: true,
      enum: {
        values: PAYMENT_METHODS,
        message: `Payment method must be one of: ${PAYMENT_METHODS.join(", ")}`
      }
    },
    paymentStatus: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      enum: {
        values: PAYMENT_STATUSES,
        message: `Payment status must be one of: ${PAYMENT_STATUSES.join(", ")}`
      },
      default: "pending"
    },
    transactionReference: {
      type: String,
      trim: true,
      default: ""
    },
    paidAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

const Payment = mongoose.model("Payment", paymentSchema);

export default Payment;
