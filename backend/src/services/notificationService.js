import Notification from "../models/Notification.js";
import { emitToUser, SOCKET_EVENTS } from "../config/socket.js";

const createHttpError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

export const createNotification = async ({ userId, title, message, type = "general", metadata = {} }) => {
  const notification = await Notification.create({
    userId,
    title,
    message,
    type,
    metadata,
  });

  emitToUser(userId.toString(), SOCKET_EVENTS.NOTIFICATION_NEW, notification);
  return notification;
};

export const getUserNotifications = async (userId) => {
  return Notification.find({ userId }).sort({ createdAt: -1 });
};

export const markNotificationAsRead = async (notificationId, requesterId) => {
  const notification = await Notification.findById(notificationId);
  if (!notification) {
    throw createHttpError(404, "Notification not found");
  }

  if (notification.userId.toString() !== requesterId) {
    throw createHttpError(403, "You are not authorised to update this notification");
  }

  notification.isRead = true;
  await notification.save();
  return notification;
};