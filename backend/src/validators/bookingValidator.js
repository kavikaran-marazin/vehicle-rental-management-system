import { body, param } from "express-validator";

export const createBookingValidator = [
  body("bookingItems")
    .isArray({ min: 1 })
    .withMessage("At least one booking item is required"),
  body("bookingItems.*.vehicleId")
    .isMongoId()
    .withMessage("Invalid vehicle ID"),
  body("bookingItems.*.startDate")
    .isISO8601()
    .withMessage("Valid start date is required"),
  body("bookingItems.*.endDate")
    .isISO8601()
    .withMessage("Valid end date is required"),
];

export const bookingIdValidator = [
  param("id").isMongoId().withMessage("Invalid booking ID"),
];

export const updateBookingItemStatusValidator = [
  param("id").isMongoId().withMessage("Invalid booking ID"),
  param("itemId").isMongoId().withMessage("Invalid booking item ID"),
  body("status")
    .isIn(["approved", "rejected"])
    .withMessage("Status must be approved or rejected"),
];

export const cancelBookingValidator = [
  param("id").isMongoId().withMessage("Invalid booking ID"),
  body("reason").optional().isString().trim().isLength({ max: 500 }),
];