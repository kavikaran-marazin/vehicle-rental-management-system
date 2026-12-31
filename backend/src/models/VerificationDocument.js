import mongoose from "mongoose";

export const DOCUMENT_TYPES = [
  "driving_license",
  "passport",
  "national_id",
  "business_registration",
];

export const VERIFICATION_STATUSES = ["pending", "approved", "rejected"];

const verificationDocumentSchema = new mongoose.Schema(
  {
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Customer ID is required"],
      index: true,
    },
    documentType: {
      type: String,
      required: [true, "Document type is required"],
      enum: DOCUMENT_TYPES,
    },
    documentNumber: {
      type: String,
      required: [true, "Document number is required"],
      trim: true,
      maxlength: 100,
    },
    documentUrl: {
      type: String,
      required: [true, "Document URL is required"],
      trim: true,
    },
    status: {
      type: String,
      enum: VERIFICATION_STATUSES,
      default: "pending",
      index: true,
    },
    reviewNote: {
      type: String,
      trim: true,
      default: "",
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

const VerificationDocument =
  mongoose.models.VerificationDocument ||
  mongoose.model("VerificationDocument", verificationDocumentSchema);

export default VerificationDocument;