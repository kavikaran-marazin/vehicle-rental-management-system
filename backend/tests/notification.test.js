import { jest } from "@jest/globals";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import request from "supertest";
import app from "../src/app.js";
import Notification from "../src/modules/notifications/notification.model.js";
import {
  notifyVerificationApproved,
  notifyVerificationRejected,
  notifyVerificationSubmitted,
} from "../src/modules/notifications/notification.service.js";
import User from "../src/modules/users/user.model.js";

describe("Notification API and Verification Notification Triggers", () => {
  const customerId = new mongoose.Types.ObjectId();
  const otherCustomerId = new mongoose.Types.ObjectId();
  const adminId = new mongoose.Types.ObjectId();
  const staffId = new mongoose.Types.ObjectId();
  const verificationId = new mongoose.Types.ObjectId();

  let customerToken;

  beforeAll(() => {
    process.env.JWT_SECRET = "notification-test-secret";
    customerToken = jwt.sign(
      { sub: customerId.toString(), role: "customer" },
      process.env.JWT_SECRET
    );
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  const mockAuthUser = (id = customerId, role = "customer") => {
    jest.spyOn(User, "findById").mockResolvedValue({
      _id: id,
      id: id.toString(),
      role,
      name: "Test User",
    });
  };

  const mockFindChain = (results) => {
    const limitMock = jest.fn().mockResolvedValue(results);
    const skipMock = jest.fn().mockReturnValue({ limit: limitMock });
    const sortMock = jest.fn().mockReturnValue({ skip: skipMock });
    const findSpy = jest.spyOn(Notification, "find").mockReturnValue({ sort: sortMock });
    return { findSpy, sortMock, skipMock, limitMock };
  };

  test("1. Authenticated user can retrieve their own notifications in descending order", async () => {
    mockAuthUser();
    const mockNotifications = [
      {
        id: new mongoose.Types.ObjectId().toString(),
        recipient: customerId,
        type: "VERIFICATION_APPROVED",
        title: "Verification Approved",
        message: "Your customer verification has been approved.",
        isRead: false,
        createdAt: new Date("2026-01-02T00:00:00Z"),
      },
      {
        id: new mongoose.Types.ObjectId().toString(),
        recipient: customerId,
        type: "VERIFICATION_REJECTED",
        title: "Verification Rejected",
        message: "Your customer verification has been rejected.",
        isRead: true,
        createdAt: new Date("2026-01-01T00:00:00Z"),
      },
    ];

    const { findSpy, sortMock, skipMock, limitMock } = mockFindChain(mockNotifications);
    jest.spyOn(Notification, "countDocuments").mockResolvedValue(2);

    const res = await request(app)
      .get("/api/notifications")
      .set("Authorization", `Bearer ${customerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(findSpy).toHaveBeenCalledWith({ recipient: customerId });
    expect(sortMock).toHaveBeenCalledWith({ createdAt: -1 });
    expect(skipMock).toHaveBeenCalledWith(0);
    expect(limitMock).toHaveBeenCalledWith(20);
    expect(res.body.data.notifications).toHaveLength(2);
    expect(res.body.data.pagination).toEqual({
      page: 1,
      limit: 20,
      total: 2,
      totalPages: 1,
    });
  });

  test("2. Unauthenticated user cannot retrieve notifications", async () => {
    const res = await request(app).get("/api/notifications");
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test("3. User cannot access another user's notifications", async () => {
    mockAuthUser();
    const { findSpy } = mockFindChain([]);
    jest.spyOn(Notification, "countDocuments").mockResolvedValue(0);

    const res = await request(app)
      .get("/api/notifications")
      .set("Authorization", `Bearer ${customerToken}`);

    expect(res.status).toBe(200);
    expect(findSpy).toHaveBeenCalledWith({ recipient: customerId });
    expect(findSpy).not.toHaveBeenCalledWith({ recipient: otherCustomerId });
  });

  test("4. Unread notification count is correct", async () => {
    mockAuthUser();
    const countSpy = jest.spyOn(Notification, "countDocuments").mockResolvedValue(3);

    const res = await request(app)
      .get("/api/notifications/unread-count")
      .set("Authorization", `Bearer ${customerToken}`);

    expect(res.status).toBe(200);
    expect(countSpy).toHaveBeenCalledWith({ recipient: customerId, isRead: false });
    expect(res.body.data).toEqual({ unreadCount: 3 });
  });

  test("5. User can mark their own notification as read", async () => {
    const notifId = new mongoose.Types.ObjectId();
    mockAuthUser();

    const mockNotif = {
      _id: notifId,
      recipient: customerId,
      isRead: false,
      readAt: null,
      save: jest.fn().mockResolvedValue(true),
    };
    jest.spyOn(Notification, "findById").mockResolvedValue(mockNotif);

    const res = await request(app)
      .patch(`/api/notifications/${notifId.toString()}/read`)
      .set("Authorization", `Bearer ${customerToken}`);

    expect(res.status).toBe(200);
    expect(mockNotif.isRead).toBe(true);
    expect(mockNotif.readAt).toBeInstanceOf(Date);
    expect(mockNotif.save).toHaveBeenCalledTimes(1);
  });

  test("6. User cannot mark another user's notification as read", async () => {
    const notifId = new mongoose.Types.ObjectId();
    mockAuthUser();

    const mockNotif = {
      _id: notifId,
      recipient: otherCustomerId,
      isRead: false,
      save: jest.fn(),
    };
    jest.spyOn(Notification, "findById").mockResolvedValue(mockNotif);

    const res = await request(app)
      .patch(`/api/notifications/${notifId.toString()}/read`)
      .set("Authorization", `Bearer ${customerToken}`);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(mockNotif.save).not.toHaveBeenCalled();
  });

  test("7. User can mark all their notifications as read", async () => {
    mockAuthUser();
    const updateSpy = jest
      .spyOn(Notification, "updateMany")
      .mockResolvedValue({ modifiedCount: 2 });

    const res = await request(app)
      .patch("/api/notifications/read-all")
      .set("Authorization", `Bearer ${customerToken}`);

    expect(res.status).toBe(200);
    expect(updateSpy).toHaveBeenCalledWith(
      { recipient: customerId, isRead: false },
      expect.objectContaining({ $set: expect.objectContaining({ isRead: true }) })
    );
    expect(res.body.data).toEqual({ modifiedCount: 2 });
  });

  test("8. Verification submission creates an Admin/Staff notification", async () => {
    const selectMock = jest.fn().mockResolvedValue([{ _id: adminId }, { _id: staffId }]);
    const userFindSpy = jest.spyOn(User, "find").mockReturnValue({ select: selectMock });
    const upsertSpy = jest.spyOn(Notification, "findOneAndUpdate").mockResolvedValue({});

    await notifyVerificationSubmitted({
      customer: { _id: customerId, name: "Jane Doe" },
      verificationId,
    });

    expect(userFindSpy).toHaveBeenCalledWith({ role: { $in: ["admin", "staff"] } });
    expect(upsertSpy).toHaveBeenCalledTimes(2);
    expect(upsertSpy.mock.calls[0][0]).toEqual({
      recipient: adminId,
      type: "VERIFICATION_SUBMITTED",
      relatedVerificationId: verificationId,
    });
    expect(upsertSpy.mock.calls[1][0]).toEqual({
      recipient: staffId,
      type: "VERIFICATION_SUBMITTED",
      relatedVerificationId: verificationId,
    });
  });

  test("9. Verification approval creates a customer notification", async () => {
    const upsertSpy = jest.spyOn(Notification, "findOneAndUpdate").mockResolvedValue({});

    await notifyVerificationApproved({
      customerId,
      verificationId,
    });

    expect(upsertSpy).toHaveBeenCalledWith(
      {
        recipient: customerId,
        type: "VERIFICATION_APPROVED",
        relatedVerificationId: verificationId,
      },
      {
        $setOnInsert: expect.objectContaining({
          recipient: customerId,
          type: "VERIFICATION_APPROVED",
          title: "Verification Approved",
          message: "Your customer verification has been approved.",
          relatedVerificationId: verificationId,
          isRead: false,
        }),
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  });

  test("10. Verification rejection creates a customer notification with reason", async () => {
    const upsertSpy = jest.spyOn(Notification, "findOneAndUpdate").mockResolvedValue({});

    await notifyVerificationRejected({
      customerId,
      verificationId,
      reason: "Document expired",
    });

    expect(upsertSpy).toHaveBeenCalledWith(
      {
        recipient: customerId,
        type: "VERIFICATION_REJECTED",
        relatedVerificationId: verificationId,
      },
      {
        $setOnInsert: expect.objectContaining({
          recipient: customerId,
          type: "VERIFICATION_REJECTED",
          title: "Verification Rejected",
          message: "Your customer verification has been rejected. Reason: Document expired",
          relatedVerificationId: verificationId,
        }),
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  });

  test("11. Invalid notification ObjectId returns 400", async () => {
    mockAuthUser();

    const res = await request(app)
      .patch("/api/notifications/not-a-valid-id/read")
      .set("Authorization", `Bearer ${customerToken}`);

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test("12. Non-existent notification returns 404", async () => {
    const missingId = new mongoose.Types.ObjectId();
    mockAuthUser();
    jest.spyOn(Notification, "findById").mockResolvedValue(null);

    const res = await request(app)
      .patch(`/api/notifications/${missingId.toString()}/read`)
      .set("Authorization", `Bearer ${customerToken}`);

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  test("13. Verification rejection without a reason uses default message", async () => {
    const upsertSpy = jest.spyOn(Notification, "findOneAndUpdate").mockResolvedValue({});

    await notifyVerificationRejected({
      customerId,
      verificationId,
    });

    expect(upsertSpy.mock.calls[0][1].$setOnInsert.message).toBe(
      "Your customer verification has been rejected."
    );
  });

  test("14. Verification submission when no Admin/Staff users exist returns empty array", async () => {
    const selectMock = jest.fn().mockResolvedValue([]);
    jest.spyOn(User, "find").mockReturnValue({ select: selectMock });
    const upsertSpy = jest.spyOn(Notification, "findOneAndUpdate");

    const result = await notifyVerificationSubmitted({
      customer: { _id: customerId, name: "Jane Doe" },
      verificationId,
    });

    expect(result).toEqual([]);
    expect(upsertSpy).not.toHaveBeenCalled();
  });

  test("15. Pagination behaviour returns requested page, limit, and metadata", async () => {
    mockAuthUser();
    const { skipMock, limitMock } = mockFindChain([]);
    jest.spyOn(Notification, "countDocuments").mockResolvedValue(25);

    const res = await request(app)
      .get("/api/notifications?page=2&limit=10")
      .set("Authorization", `Bearer ${customerToken}`);

    expect(res.status).toBe(200);
    expect(skipMock).toHaveBeenCalledWith(10);
    expect(limitMock).toHaveBeenCalledWith(10);
    expect(res.body.data.pagination).toEqual({
      page: 2,
      limit: 10,
      total: 25,
      totalPages: 3,
    });
  });

  test("16. Invalid pagination query parameters return 400", async () => {
    mockAuthUser();

    const res = await request(app)
      .get("/api/notifications?page=0&limit=500")
      .set("Authorization", `Bearer ${customerToken}`);

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test("17. Duplicate prevention uses $setOnInsert so already-read notifications are not reset", async () => {
    const existingReadNotif = {
      _id: new mongoose.Types.ObjectId(),
      recipient: customerId,
      type: "VERIFICATION_APPROVED",
      relatedVerificationId: verificationId,
      isRead: true,
      readAt: new Date("2026-01-01T00:00:00Z"),
    };
    const upsertSpy = jest
      .spyOn(Notification, "findOneAndUpdate")
      .mockResolvedValue(existingReadNotif);

    const result = await notifyVerificationApproved({ customerId, verificationId });

    const updatePayload = upsertSpy.mock.calls[0][1];
    expect(updatePayload).toHaveProperty("$setOnInsert");
    expect(updatePayload).not.toHaveProperty("$set");
    expect(result.isRead).toBe(true);
  });
});
