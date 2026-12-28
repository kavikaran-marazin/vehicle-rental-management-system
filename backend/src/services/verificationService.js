import VerificationDocument from "../models/VerificationDocument.js";
import { emitToRoles, emitToUser, SOCKET_EVENTS } from "../config/socket.js";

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

  return document;
};