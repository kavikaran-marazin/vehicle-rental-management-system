import express from "express";
import authenticate from "../middleware/authenticate.js";
import authorizeRoles from "../middleware/authorizeRoles.js";
import validateRequest from "../middleware/validateRequest.js";
import {
  createInspection,
  getInspectionsByBooking,
} from "../controllers/inspectionController.js";
import {
  bookingIdParamValidator,
  createInspectionValidator,
} from "../validators/inspectionValidator.js";

const router = express.Router();

router.use(authenticate);

router.post("/", authorizeRoles("staff", "admin"), createInspectionValidator, validateRequest, createInspection);
router.get("/booking/:bookingId", authorizeRoles("staff", "admin"), bookingIdParamValidator, validateRequest, getInspectionsByBooking);

export default router;