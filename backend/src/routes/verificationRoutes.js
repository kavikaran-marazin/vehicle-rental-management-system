import express from "express";
import { param } from "express-validator";
import authenticate from "../middleware/authenticate.js";
import authorizeRoles from "../middleware/authorizeRoles.js";
import validateRequest from "../middleware/validateRequest.js";
import {
  deleteDocument,
  getVerificationStatus,
  reviewDocument,
  submitDocument,
  updateDocument,
} from "../controllers/verificationController.js";
import {
  reviewDocumentValidator,
  submitDocumentValidator,
} from "../validators/verificationValidator.js";

const router = express.Router();
const validId = param("id").isMongoId().withMessage("Invalid verification document ID");

router.use(authenticate);

router.post("/documents", authorizeRoles("customer"), submitDocumentValidator, validateRequest, submitDocument);
router.get("/status", authorizeRoles("customer"), getVerificationStatus);
router.put("/documents/:id", authorizeRoles("customer"), validId, submitDocumentValidator, validateRequest, updateDocument);
router.delete("/documents/:id", authorizeRoles("customer"), validId, validateRequest, deleteDocument);
router.patch("/:id/review", authorizeRoles("admin", "staff"), reviewDocumentValidator, validateRequest, reviewDocument);

export default router;