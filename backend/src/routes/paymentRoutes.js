import express from "express";
import validateRequest from "../middleware/validateRequest.js";
import { requireAuth, requireRole } from "../middleware/authPlaceholder.js";
import {
  createPayment,
  getMyPayments,
  getPaymentById,
  getPaymentsByBooking,
  listPayments,
  updatePaymentStatus
} from "../controllers/paymentController.js";
import {
  bookingIdParamValidator,
  createPaymentValidator,
  paymentIdParamValidator,
  updatePaymentStatusValidator
} from "../validators/paymentValidator.js";

const router = express.Router();

router.use(requireAuth);

router.post("/", createPaymentValidator, validateRequest, createPayment);
router.get("/", requireRole("admin", "staff"), listPayments);
router.get("/my", getMyPayments);
router.get(
  "/booking/:bookingId",
  bookingIdParamValidator,
  validateRequest,
  getPaymentsByBooking
);
router.get("/:id", paymentIdParamValidator, validateRequest, getPaymentById);
router.patch(
  "/:id/status",
  requireRole("admin", "staff"),
  updatePaymentStatusValidator,
  validateRequest,
  updatePaymentStatus
);

export default router;
