import express from "express";
import authenticate from "../middleware/authenticate.js";
import authorizeRoles from "../middleware/authorizeRoles.js";
import validateRequest from "../middleware/validateRequest.js";
import {
  getTrackingByBooking,
  updateTrackingLocation,
} from "../controllers/trackingController.js";
import {
  bookingIdParamValidator,
  recordTrackingValidator,
} from "../validators/trackingValidator.js";

const router = express.Router();

router.use(authenticate);

router.get("/:bookingId", bookingIdParamValidator, validateRequest, getTrackingByBooking);
router.post(
  "/:bookingId",
  authorizeRoles("staff", "admin"),
  recordTrackingValidator,
  validateRequest,
  updateTrackingLocation
);

export default router;