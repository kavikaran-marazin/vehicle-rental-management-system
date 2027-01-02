import VerificationDocument from "../models/VerificationDocument.js";
import User from "../models/User.js";
import { emitToRoles, emitToUser, SOCKET_EVENTS } from "../config/socket.js";
import { createNotification } from "./notificationService.js";

const createHttpError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

export const submitVerificationDocument = async (payload, customerId) => {
  const document = await VerificationDocument.create({
    customerId,
    documentType: payload.documentType,
    documentNumber: payload.documentNumber,
    documentUrl: payload.documentUrl,
    status: "pending",
  });

  emitToRoles(["admin", "staff"], SOCKET_EVENTS.NOTIFICATION_NEW, {
    type: "verification_submitted",
    documentId: document._id.toString(),
  });

  try {
    const recipients = await User.find({ role: { $in: ["admin", "staff"] } }).select("_id");
    if (Array.isArray(recipients) && recipients.length > 0) {
      await Promise.all(
        recipients.map((recipient) =>
          createNotification({
            userId: recipient._id,
            title: "New Customer Verification Submitted",
            message: "A customer submitted verification documents for review.",
            type: "VERIFICATION_SUBMITTED",
            metadata: {
              documentId: document._id.toString(),
              customerId: customerId.toString(),
            },
          })
        )
      );
    }
  } catch {
    // Notification side-effects should not fail verification submission
  }

  return document;
};

export const getCustomerVerificationStatus = async (customerId) => {
  const documents = await VerificationDocument.find({ customerId }).sort({ createdAt: -1 });
  const overallStatus = documents.some((doc) => doc.status === "approved")
    ? "approved"
    : documents.some((doc) => doc.status === "pending")
      ? "pending"
      : documents.length > 0
        ? "rejected"
        : "unverified";

  return { overallStatus, documents };
};

export const reviewVerificationDocument = async (documentId, { status, reviewNote }, reviewerId) => {
  const document = await VerificationDocument.findById(documentId);
  if (!document) {
    throw createHttpError(404, "Verification document not found");
  }

  document.status = status;
  document.reviewNote = reviewNote || "";
  document.reviewedBy = reviewerId;
  document.reviewedAt = new Date();
  await document.save();

  emitToUser(document.customerId.toString(), SOCKET_EVENTS.VERIFICATION_STATUS_UPDATED, {
    documentId: document._id.toString(),
    status: document.status,
    reviewNote: document.reviewNote,
  });

  try {
    if (document.status === "approved") {
      await createNotification({
        userId: document.customerId,
        title: "Verification Approved",
        message: "Your customer verification has been approved.",
        type: "VERIFICATION_APPROVED",
        metadata: { documentId: document._id.toString() },
      });
    } else if (document.status === "rejected") {
      const reasonSuffix = document.reviewNote ? ` Reason: ${document.reviewNote}` : "";
      await createNotification({
        userId: document.customerId,
        title: "Verification Rejected",
        message: `Your customer verification has been rejected.${reasonSuffix}`,
        type: "VERIFICATION_REJECTED",
        metadata: {
          documentId: document._id.toString(),
          reviewNote: document.reviewNote,
        },
      });
    }
  } catch {
    // Notification side-effects should not fail verification review
  }

  return document;
};
export const updateVerificationDocument = async (documentId, payload, customerId) => {
  const document = await VerificationDocument.findOne({ _id: documentId, customerId });
  if (!document) throw createHttpError(404, "Verification document not found");
  if (document.status === "approved") throw createHttpError(409, "Approved documents cannot be changed");

  const { documentType, documentNumber, documentUrl } = payload;
  document.set({ documentType, documentNumber, documentUrl, status: "pending", reviewNote: "", reviewedBy: null, reviewedAt: null });
  return document.save();
};

export const deleteVerificationDocument = async (documentId, customerId) => {
  const document = await VerificationDocument.findOneAndDelete({ _id: documentId, customerId });
  if (!document) throw createHttpError(404, "Verification document not found");
};