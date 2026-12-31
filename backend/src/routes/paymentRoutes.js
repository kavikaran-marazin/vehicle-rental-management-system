import express from "express";
import validateRequest from "../middleware/validateRequest.js";
import authenticate from "../middleware/authenticate.js";
import authorizeRoles from "../middleware/authorizeRoles.js";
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

router.use(authenticate);

router.post("/", createPaymentValidator, validateRequest, createPayment);
router.get("/", authorizeRoles("admin", "staff"), listPayments);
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
  authorizeRoles("admin", "staff"),
  updatePaymentStatusValidator,
  validateRequest,
  updatePaymentStatus
);

export default router;
