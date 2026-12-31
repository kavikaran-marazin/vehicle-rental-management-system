import express from "express";
import { param, query } from "express-validator";
import authenticate from "../../middleware/authenticate.js";
import validateRequest from "../../middleware/validateRequest.js";
import sendResponse from "../../utils/apiResponse.js";
import {
  getUnreadCount,
  getUserNotifications,
  markAllAsRead,
  markAsRead,
} from "./notification.service.js";

const router = express.Router();

router.use(authenticate);

router.get(
  "/",
  [
    query("page").optional().isInt({ min: 1 }).withMessage("Page must be a positive integer"),
    query("limit")
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage("Limit must be an integer between 1 and 100"),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const result = await getUserNotifications(req.user._id, {
        page: req.query.page,
        limit: req.query.limit,
      });
      return sendResponse(res, 200, "Notifications retrieved successfully", result);
    } catch (error) {
      return next(error);
    }
  }
);

router.get("/unread-count", async (req, res, next) => {
  try {
    const unreadCount = await getUnreadCount(req.user._id);
    return sendResponse(res, 200, "Unread notification count retrieved successfully", {
      unreadCount,
    });
  } catch (error) {
    return next(error);
  }
});

router.patch("/read-all", async (req, res, next) => {
  try {
    const result = await markAllAsRead(req.user._id);
    return sendResponse(res, 200, "All notifications marked as read", result);
  } catch (error) {
    return next(error);
  }
});

router.patch(
  "/:id/read",
  [param("id").isMongoId().withMessage("Invalid notification ID")],
  validateRequest,
  async (req, res, next) => {
    try {
      const notification = await markAsRead(req.params.id, req.user._id);
      return sendResponse(res, 200, "Notification marked as read", notification);
    } catch (error) {
      return next(error);
    }
  }
);

export default router;
