import { Router } from "express";
import authenticate from "../../middleware/authenticate.js";
import authorizeRoles from "../../middleware/authorizeRoles.js";
import {
  createDocument,
  getDocuments,
  updateDocument,
  deleteDocument,
  reviewDocument,
} from "./verificationDocument.controller.js";

const router = Router();

router.use(authenticate); // everyone must be logged in

router.post("/", authorizeRoles("customer"), createDocument);
router.get("/", getDocuments);
router.put("/:id", updateDocument);
router.delete("/:id", deleteDocument);
router.patch("/:id/review", authorizeRoles("admin", "staff"), reviewDocument);

export default router;