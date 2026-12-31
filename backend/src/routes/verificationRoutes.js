import express from "express";
import authenticate from "../middleware/authenticate.js";
import authorizeRoles from "../middleware/authorizeRoles.js";
import validateRequest from "../middleware/validateRequest.js";
import {
  getVerificationStatus,
  reviewDocument,
  submitDocument,
} from "../controllers/verificationController.js";
import {
  reviewDocumentValidator,
  submitDocumentValidator,
} from "../validators/verificationValidator.js";

const router = express.Router();

router.use(authenticate);

router.post(
  "/documents",
  authorizeRoles("customer"),
  submitDocumentValidator,
  validateRequest,
  submitDocument
);
router.get("/status", authorizeRoles("customer"), getVerificationStatus);
router.patch(
  "/:id/review",
  authorizeRoles("admin", "staff"),
  reviewDocumentValidator,
  validateRequest,
  reviewDocument
);

export default router;