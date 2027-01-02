import express from "express";
import { body, param } from "express-validator";
import authenticate from "../middleware/authenticate.js";
import authorizeRoles from "../middleware/authorizeRoles.js";
import validateRequest from "../middleware/validateRequest.js";
import {
  createInspection,
  deleteInspection,
  getInspectionsByBooking,
  updateInspection,
} from "../controllers/inspectionController.js";
import {
  bookingIdParamValidator,
  createInspectionValidator,
} from "../validators/inspectionValidator.js";

const router = express.Router();
const validId = param("id").isMongoId().withMessage("Invalid inspection ID");
const updateRules = [
  body("mileage").optional().isFloat({ min: 0 }),
  body("fuelLevel").optional().isFloat({ min: 0, max: 100 }),
  body("damageReported").optional().isBoolean(),
];

router.use(authenticate, authorizeRoles("staff", "admin"));

router.post("/", createInspectionValidator, validateRequest, createInspection);
router.get("/booking/:bookingId", bookingIdParamValidator, validateRequest, getInspectionsByBooking);
router.put("/:id", validId, updateRules, validateRequest, updateInspection);
router.delete("/:id", validId, validateRequest, deleteInspection);

export default router;