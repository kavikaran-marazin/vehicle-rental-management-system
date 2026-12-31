import { body, param } from "express-validator";
import {
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  SUPPORTED_CURRENCIES
} from "../models/Payment.js";

export const createPaymentValidator = [
  body("bookingId")
    .notEmpty()
    .withMessage("Booking ID is required")
    .isMongoId()
    .withMessage("Booking ID must be a valid MongoDB ObjectId"),

  body("customerId")
    .optional()
    .isMongoId()
    .withMessage("Customer ID must be a valid MongoDB ObjectId"),

  body("amount")
    .notEmpty()
    .withMessage("Amount is required")
    .isFloat({ gt: 0 })
    .withMessage("Amount must be a number greater than 0"),

  body("currency")
    .optional()
    .isString()
    .trim()
    .toUpperCase()
    .isIn(SUPPORTED_CURRENCIES)
    .withMessage(`Currency must be one of: ${SUPPORTED_CURRENCIES.join(", ")}`),

  body("paymentMethod")
    .notEmpty()
    .withMessage("Payment method is required")
    .isString()
    .trim()
    .toLowerCase()
    .isIn(PAYMENT_METHODS)
    .withMessage(`Payment method must be one of: ${PAYMENT_METHODS.join(", ")}`),

  body("paymentStatus")
    .optional()
    .isString()
    .trim()
    .toLowerCase()
    .isIn(PAYMENT_STATUSES)
    .withMessage(`Payment status must be one of: ${PAYMENT_STATUSES.join(", ")}`),

  body("transactionReference")
    .optional()
    .isString()
    .trim()
    .isLength({ max: 100 })
    .withMessage("Transaction reference must be at most 100 characters")
];

export const bookingIdParamValidator = [
  param("bookingId")
    .isMongoId()
    .withMessage("Booking ID must be a valid MongoDB ObjectId")
];

export const paymentIdParamValidator = [
  param("id")
    .isMongoId()
    .withMessage("Payment ID must be a valid MongoDB ObjectId")
];

export const updatePaymentStatusValidator = [
  ...paymentIdParamValidator,
  body("paymentStatus")
    .notEmpty()
    .withMessage("Payment status is required")
    .isString()
    .trim()
    .toLowerCase()
    .isIn(PAYMENT_STATUSES)
    .withMessage(`Payment status must be one of: ${PAYMENT_STATUSES.join(", ")}`)
];
