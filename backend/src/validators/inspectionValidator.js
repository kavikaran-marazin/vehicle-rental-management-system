import { body, param } from "express-validator";
import { INSPECTION_TYPES } from "../models/Inspection.js";

export const createInspectionValidator = [
  body("bookingId").isMongoId().withMessage("Invalid booking ID"),
  body("vehicleId").isMongoId().withMessage("Invalid vehicle ID"),
  body("type").optional().isIn(INSPECTION_TYPES).withMessage("Invalid inspection type"),
  body("mileage").isFloat({ min: 0 }).withMessage("Mileage must be 0 or greater"),
  body("fuelLevel").isFloat({ min: 0, max: 100 }).withMessage("Fuel level must be between 0 and 100"),
  body("conditionNotes").optional().isString().trim().isLength({ max: 1000 }),
  body("damageReported").optional().isBoolean(),
  body("damageDescription").optional().isString().trim().isLength({ max: 1000 }),
];

export const bookingIdParamValidator = [
  param("bookingId").isMongoId().withMessage("Invalid booking ID"),
];