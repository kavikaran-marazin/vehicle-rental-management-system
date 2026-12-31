import sendResponse from "../utils/apiResponse.js";
import * as notificationService from "../services/notificationService.js";

export const getMyNotifications = async (req, res, next) => {
  try {
    const userId = req.user._id?.toString() || req.user.id;
    const notifications = await notificationService.getUserNotifications(userId);
    return sendResponse(res, 200, "Notifications retrieved successfully", notifications);
  } catch (error) {
    return next(error);
  }
};

export const markAsRead = async (req, res, next) => {
  try {
    const userId = req.user._id?.toString() || req.user.id;
    const notification = await notificationService.markNotificationAsRead(req.params.id, userId);
    return sendResponse(res, 200, "Notification marked as read", notification);
  } catch (error) {
    return next(error);
  }
};