import Notification from "./notification.model.js";
import User from "../users/user.model.js";

const createHttpError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

/**
 * Create a single notification for a recipient.
 * When relatedVerificationId is provided, uses an atomic upsert ($setOnInsert)
 * so duplicate events do not create duplicates or reset an already-read notification.
 */
export const createNotification = async ({
  recipient,
  type,
  title,
  message,
  relatedVerificationId = null,
}) => {
  if (relatedVerificationId) {
    return Notification.findOneAndUpdate(
      { recipient, type, relatedVerificationId },
      {
        $setOnInsert: {
          recipient,
          type,
          title,
          message,
          relatedVerificationId,
          isRead: false,
          readAt: null,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }

  return Notification.create({
    recipient,
    type,
    title,
    message,
    relatedVerificationId,
  });
};

/**
 * Notify all Admin and Staff users when a customer submits verification documents.
 * Integration point: call after verification submission succeeds.
 */
export const notifyVerificationSubmitted = async ({ customer, verificationId = null }) => {
  const recipients = await User.find({ role: { $in: ["admin", "staff"] } }).select("_id");
  if (!recipients.length) return [];

  const customerLabel = customer?.name
    ? `${customer.name} (${customer._id || customer.id})`
    : `Customer ${customer?._id || customer?.id || ""}`.trim();

  const title = "New Customer Verification Submitted";
  const message = `${customerLabel} submitted verification documents for review.`;

  if (verificationId) {
    return Promise.all(
      recipients.map((user) =>
        createNotification({
          recipient: user._id,
          type: "VERIFICATION_SUBMITTED",
          title,
          message,
          relatedVerificationId: verificationId,
        })
      )
    );
  }

  const docs = recipients.map((user) => ({
    recipient: user._id,
    type: "VERIFICATION_SUBMITTED",
    title,
    message,
    relatedVerificationId: null,
  }));

  return Notification.insertMany(docs);
};

/**
 * Notify a customer when their verification is approved.
 * Integration point: call after verification approval succeeds.
 */
export const notifyVerificationApproved = async ({ customerId, verificationId = null }) => {
  return createNotification({
    recipient: customerId,
    type: "VERIFICATION_APPROVED",
    title: "Verification Approved",
    message: "Your customer verification has been approved.",
    relatedVerificationId: verificationId,
  });
};

/**
 * Notify a customer when their verification is rejected.
 * Integration point: call after verification rejection succeeds.
 */
export const notifyVerificationRejected = async ({
  customerId,
  verificationId = null,
  reason = "",
}) => {
  const trimmedReason = typeof reason === "string" ? reason.trim() : "";
  const message = trimmedReason
    ? `Your customer verification has been rejected. Reason: ${trimmedReason}`
    : "Your customer verification has been rejected.";

  return createNotification({
    recipient: customerId,
    type: "VERIFICATION_REJECTED",
    title: "Verification Rejected",
    message,
    relatedVerificationId: verificationId,
  });
};

/**
 * Retrieve paginated notifications for the authenticated user in descending creation order.
 */
export const getUserNotifications = async (userId, { page = 1, limit = 20 } = {}) => {
  const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 20));
  const skip = (safePage - 1) * safeLimit;

  const [notifications, total] = await Promise.all([
    Notification.find({ recipient: userId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit),
    Notification.countDocuments({ recipient: userId }),
  ]);

  return {
    notifications,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.ceil(total / safeLimit),
    },
  };
};

/**
 * Count unread notifications for the authenticated user.
 */
export const getUnreadCount = async (userId) => {
  return Notification.countDocuments({ recipient: userId, isRead: false });
};

/**
 * Mark a single notification as read after verifying ownership.
 */
export const markAsRead = async (notificationId, userId) => {
  const notification = await Notification.findById(notificationId);
  if (!notification) {
    throw createHttpError(404, "Notification not found");
  }

  if (notification.recipient.toString() !== userId.toString()) {
    throw createHttpError(403, "You are not authorised to access this notification");
  }

  if (!notification.isRead) {
    notification.isRead = true;
    notification.readAt = new Date();
    await notification.save();
  }

  return notification;
};

/**
 * Mark all unread notifications for the authenticated user as read.
 */
export const markAllAsRead = async (userId) => {
  const result = await Notification.updateMany(
    { recipient: userId, isRead: false },
    { $set: { isRead: true, readAt: new Date() } }
  );

  return { modifiedCount: result.modifiedCount ?? 0 };
};
