import { body, param, query } from "express-validator";
import { MAINTENANCE_STATUSES } from "../models/Maintenance.js";

export const createMaintenanceValidator = [
  body("vehicleId").isMongoId().withMessage("Invalid vehicle ID"),
  body("title").trim().notEmpty().withMessage("Title is required").isLength({ max: 150 }),
  body("description").optional().isString().trim().isLength({ max: 1000 }),
  body("cost").optional().isFloat({ min: 0 }).withMessage("Cost cannot be negative"),
  body("status").optional().isIn(MAINTENANCE_STATUSES).withMessage("Invalid maintenance status"),
  body("scheduledDate").optional().isISO8601().withMessage("Invalid scheduled date"),
];

export const listMaintenanceValidator = [
  query("vehicleId").optional().isMongoId().withMessage("Invalid vehicle ID"),
  query("status").optional().isIn(MAINTENANCE_STATUSES).withMessage("Invalid maintenance status"),
];

export const updateMaintenanceValidator = [
  param("id").isMongoId().withMessage("Invalid maintenance ID"),
  body("title").optional().trim().notEmpty().isLength({ max: 150 }),
  body("description").optional().isString().trim().isLength({ max: 1000 }),
  body("cost").optional().isFloat({ min: 0 }),
  body("status").optional().isIn(MAINTENANCE_STATUSES),
  body("scheduledDate").optional().isISO8601(),
];