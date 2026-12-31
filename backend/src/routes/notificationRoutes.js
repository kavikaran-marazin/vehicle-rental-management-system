import express from "express";
import authenticate from "../middleware/authenticate.js";
import validateRequest from "../middleware/validateRequest.js";
import {
  getMyNotifications,
  markAsRead,
} from "../controllers/notificationController.js";
import { notificationIdValidator } from "../validators/notificationValidator.js";

const router = express.Router();

router.use(authenticate);

router.get("/", getMyNotifications);
router.patch("/:id/read", notificationIdValidator, validateRequest, markAsRead);

export default router;