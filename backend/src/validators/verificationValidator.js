import { body, param } from "express-validator";
import { DOCUMENT_TYPES } from "../models/VerificationDocument.js";

export const submitDocumentValidator = [
  body("documentType")
    .isIn(DOCUMENT_TYPES)
    .withMessage(`Document type must be one of: ${DOCUMENT_TYPES.join(", ")}`),
  body("documentNumber")
    .trim()
    .notEmpty()
    .withMessage("Document number is required")
    .isLength({ max: 100 }),
  body("documentUrl")
    .trim()
    .isURL({ protocols: ["http", "https"], require_protocol: true })
    .withMessage("Valid document URL is required"),
];

export const reviewDocumentValidator = [
  param("id").isMongoId().withMessage("Invalid verification document ID"),
  body("status")
    .isIn(["approved", "rejected"])
    .withMessage("Status must be approved or rejected"),
  body("reviewNote").optional().isString().trim().isLength({ max: 500 }),
];