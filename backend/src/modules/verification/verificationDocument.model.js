import mongoose from "mongoose";

const verificationDocumentSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  documentType: { type: String, enum: ["nic", "passport", "driving_licence"], required: true },
  fileReference: { type: String, required: true, trim: true },
  verificationStatus: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  reviewNote: { type: String, trim: true },
  submittedAt: { type: Date, default: Date.now },
  reviewedAt: { type: Date },
}, { timestamps: true });

export default mongoose.model("VerificationDocument", verificationDocumentSchema);