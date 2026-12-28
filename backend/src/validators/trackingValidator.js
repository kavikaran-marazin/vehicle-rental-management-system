import { body, param } from "express-validator";

export const bookingIdParamValidator = [
  param("bookingId").isMongoId().withMessage("Invalid booking ID"),
];

export const recordTrackingValidator = [
  ...bookingIdParamValidator,
  body("vehicleId").isMongoId().withMessage("Invalid vehicle ID"),
  body("latitude").isFloat({ min: -90, max: 90 }).withMessage("Latitude must be between -90 and 90"),
  body("longitude").isFloat({ min: -180, max: 180 }).withMessage("Longitude must be between -180 and 180"),
  body("speed").optional().isFloat({ min: 0 }),
  body("heading").optional().isFloat({ min: 0, max: 360 }),
];