import VerificationDocument from "./verificationDocument.model.js";
import { documentsChanged } from "../../socket.js";

const send = (res, code, message, data = null) =>
  res.status(code).json({ success: code < 400, message, data });

// Catches errors so the server does not crash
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

// Customers can reach only their own documents
const ownerFilter = (req) =>
  req.user.role === "customer" ? { _id: req.params.id, userId: req.user._id } : { _id: req.params.id };

// CREATE
export const createDocument = handle(async (req, res) => {
  const { documentType, fileReference } = req.body;
  const document = await VerificationDocument.create({ userId: req.user._id, documentType, fileReference });
  documentsChanged(document.userId);
  send(res, 201, "Document submitted", document);
});

// READ all
export const getDocuments = handle(async (req, res) => {
  const filter = req.user.role === "customer" ? { userId: req.user._id } : {};
  send(res, 200, "Documents found", await VerificationDocument.find(filter));
});

// UPDATE (not allowed after approval)
export const updateDocument = handle(async (req, res) => {
  const document = await VerificationDocument.findOne(ownerFilter(req));
  if (!document) return send(res, 404, "Document not found");
  if (document.verificationStatus === "approved") return send(res, 409, "Approved documents cannot be changed");
  const { documentType, fileReference } = req.body;
  document.set({ documentType, fileReference, verificationStatus: "pending" });
  document.set({ reviewedBy: undefined, reviewedAt: undefined, reviewNote: undefined });
  await document.save();
  documentsChanged(document.userId);
  send(res, 200, "Document updated", document);
});

// DELETE
export const deleteDocument = handle(async (req, res) => {
  const document = await VerificationDocument.findOneAndDelete(ownerFilter(req));
  if (!document) return send(res, 404, "Document not found");
  documentsChanged(document.userId);
  send(res, 200, "Document deleted");
});

// REVIEW (staff and admin)
export const reviewDocument = handle(async (req, res) => {
  const { verificationStatus, reviewNote } = req.body;
  if (!["approved", "rejected"].includes(verificationStatus)) {
    return send(res, 400, "Status must be approved or rejected");
  }
  const document = await VerificationDocument.findByIdAndUpdate(
    req.params.id,
    { verificationStatus, reviewNote, reviewedBy: req.user._id, reviewedAt: new Date() },
    { new: true, runValidators: true },
  );
  if (!document) return send(res, 404, "Document not found");
  documentsChanged(document.userId);
  send(res, 200, "Document reviewed", document);
});