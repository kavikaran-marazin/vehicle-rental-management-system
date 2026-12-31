import { jest } from "@jest/globals";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import request from "supertest";
import app from "../src/app.js";
import Notification from "../src/models/Notification.js";
import User from "../src/models/User.js";
import VerificationDocument from "../src/models/VerificationDocument.js";
import {
  reviewVerificationDocument,
  submitVerificationDocument,
} from "../src/services/verificationService.js";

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

  test("1. Authenticated user can retrieve their own notifications in descending order", async () => {
    mockAuthUser();
    const mockNotifications = [
      {
        id: new mongoose.Types.ObjectId().toString(),
        userId: customerId,
        type: "VERIFICATION_APPROVED",
        title: "Verification Approved",
        message: "Your customer verification has been approved.",
        isRead: false,
        createdAt: new Date("2026-01-02T00:00:00Z"),
      },
    ];

    const sortMock = jest.fn().mockResolvedValue(mockNotifications);
    const findSpy = jest.spyOn(Notification, "find").mockReturnValue({ sort: sortMock });

    const res = await request(app)
      .get("/api/notifications")
      .set("Authorization", `Bearer ${customerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(findSpy).toHaveBeenCalledWith({ userId: customerId.toString() });
    expect(sortMock).toHaveBeenCalledWith({ createdAt: -1 });
    expect(res.body.data).toHaveLength(1);
  });

  test("2. Unauthenticated user cannot retrieve notifications", async () => {
    const res = await request(app).get("/api/notifications");
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test("3. User cannot access another user's notifications", async () => {
    mockAuthUser();
    const sortMock = jest.fn().mockResolvedValue([]);
    const findSpy = jest.spyOn(Notification, "find").mockReturnValue({ sort: sortMock });

    const res = await request(app)
      .get("/api/notifications")
      .set("Authorization", `Bearer ${customerToken}`);

    expect(res.status).toBe(200);
    expect(findSpy).toHaveBeenCalledWith({ userId: customerId.toString() });
    expect(findSpy).not.toHaveBeenCalledWith({ userId: otherCustomerId.toString() });
  });

  test("4. User can mark their own notification as read", async () => {
    const notifId = new mongoose.Types.ObjectId();
    mockAuthUser();

    const mockNotif = {
      _id: notifId,
      userId: customerId,
      isRead: false,
      save: jest.fn().mockResolvedValue(true),
    };
    jest.spyOn(Notification, "findById").mockResolvedValue(mockNotif);

    const res = await request(app)
      .patch(`/api/notifications/${notifId.toString()}/read`)
      .set("Authorization", `Bearer ${customerToken}`);

    expect(res.status).toBe(200);
    expect(mockNotif.isRead).toBe(true);
    expect(mockNotif.save).toHaveBeenCalledTimes(1);
  });

  test("5. User cannot mark another user's notification as read", async () => {
    const notifId = new mongoose.Types.ObjectId();
    mockAuthUser();

    const mockNotif = {
      _id: notifId,
      userId: otherCustomerId,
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

  test("6. Invalid notification ObjectId returns 400", async () => {
    mockAuthUser();

    const res = await request(app)
      .patch("/api/notifications/not-a-valid-id/read")
      .set("Authorization", `Bearer ${customerToken}`);

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test("7. Non-existent notification returns 404", async () => {
    const missingId = new mongoose.Types.ObjectId();
    mockAuthUser();
    jest.spyOn(Notification, "findById").mockResolvedValue(null);

    const res = await request(app)
      .patch(`/api/notifications/${missingId.toString()}/read`)
      .set("Authorization", `Bearer ${customerToken}`);

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  test("8. Verification submission creates Admin and Staff notifications", async () => {
    jest.spyOn(VerificationDocument, "create").mockResolvedValue({
      _id: verificationId,
      customerId,
      status: "pending",
    });
    const selectMock = jest.fn().mockResolvedValue([{ _id: adminId }, { _id: staffId }]);
    jest.spyOn(User, "find").mockReturnValue({ select: selectMock });
    const createSpy = jest.spyOn(Notification, "create").mockResolvedValue({});

    await submitVerificationDocument(
      { documentType: "passport", documentNumber: "P123", documentUrl: "https://example.com/doc.pdf" },
      customerId
    );

    expect(createSpy).toHaveBeenCalledTimes(2);
    expect(createSpy.mock.calls[0][0]).toMatchObject({
      userId: adminId,
      type: "VERIFICATION_SUBMITTED",
    });
    expect(createSpy.mock.calls[1][0]).toMatchObject({
      userId: staffId,
      type: "VERIFICATION_SUBMITTED",
    });
  });

  test("9. Verification approval creates a customer notification", async () => {
    jest.spyOn(VerificationDocument, "findById").mockResolvedValue({
      _id: verificationId,
      customerId,
      status: "pending",
      save: jest.fn().mockResolvedValue(true),
    });
    const createSpy = jest.spyOn(Notification, "create").mockResolvedValue({});

    await reviewVerificationDocument(verificationId, { status: "approved" }, adminId);

    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: customerId,
        type: "VERIFICATION_APPROVED",
        title: "Verification Approved",
      })
    );
  });

  test("10. Verification rejection creates a customer notification with reason", async () => {
    jest.spyOn(VerificationDocument, "findById").mockResolvedValue({
      _id: verificationId,
      customerId,
      status: "pending",
      save: jest.fn().mockResolvedValue(true),
    });
    const createSpy = jest.spyOn(Notification, "create").mockResolvedValue({});

    await reviewVerificationDocument(
      verificationId,
      { status: "rejected", reviewNote: "Document expired" },
      adminId
    );

    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: customerId,
        type: "VERIFICATION_REJECTED",
        message: "Your customer verification has been rejected. Reason: Document expired",
      })
    );
  });
});
