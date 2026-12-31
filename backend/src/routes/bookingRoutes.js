import express from "express";
import authenticate from "../middleware/authenticate.js";
import authorizeRoles from "../middleware/authorizeRoles.js";
import validateRequest from "../middleware/validateRequest.js";
import {
  cancelBooking,
  createBooking,
  getBookingById,
  getMyBookings,
  returnBooking,
  updateBookingItemStatus,
} from "../controllers/bookingController.js";
import {
  bookingIdValidator,
  cancelBookingValidator,
  createBookingValidator,
  updateBookingItemStatusValidator,
} from "../validators/bookingValidator.js";

const router = express.Router();

router.use(authenticate);

router.post("/", authorizeRoles("customer"), createBookingValidator, validateRequest, createBooking);
router.get("/my", authorizeRoles("customer"), getMyBookings);
router.get("/:id", bookingIdValidator, validateRequest, getBookingById);
router.patch(
  "/:id/items/:itemId/status",
  authorizeRoles("admin", "staff"),
  updateBookingItemStatusValidator,
  validateRequest,
  updateBookingItemStatus
);
router.post(
  "/:id/cancel",
  authorizeRoles("customer", "staff", "admin"),
  cancelBookingValidator,
  validateRequest,
  cancelBooking
);
router.patch(
  "/:id/return",
  authorizeRoles("staff", "admin"),
  bookingIdValidator,
  validateRequest,
  returnBooking
);

export default router;