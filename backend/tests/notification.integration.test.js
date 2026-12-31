import bcrypt from "bcryptjs";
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

const integration = process.env.MONGO_TEST_URI ? describe : describe.skip;

integration("Notification module (MongoDB integration)", () => {
  let admin;
  let customer;
  let otherCustomer;
  let customerToken;
  let otherCustomerToken;

  beforeAll(async () => {
    process.env.JWT_SECRET = "notification-integration-secret";
    await mongoose.connect(process.env.MONGO_TEST_URI);
    await User.deleteMany({ email: /@notif-integration\.test$/ });

    const passwordHash = await bcrypt.hash("TestPass123", 4);
    admin = await User.create({
      name: "Notif Admin",
      email: "admin@notif-integration.test",
      passwordHash,
      role: "admin",
    });
    customer = await User.create({
      name: "Notif Customer",
      email: "customer@notif-integration.test",
      passwordHash,
      role: "customer",
      customerType: "tourist",
    });
    otherCustomer = await User.create({
      name: "Other Customer",
      email: "other@notif-integration.test",
      passwordHash,
      role: "customer",
      customerType: "business",
    });

    await Notification.deleteMany({
      recipient: { $in: [admin._id, customer._id, otherCustomer._id] },
    });

    const login1 = await request(app)
      .post("/api/auth/login")
      .send({ email: customer.email, password: "TestPass123" });
    customerToken = login1.body.data.token;

    const login2 = await request(app)
      .post("/api/auth/login")
      .send({ email: otherCustomer.email, password: "TestPass123" });
    otherCustomerToken = login2.body.data.token;
  });

  afterAll(async () => {
    await Notification.deleteMany({
      recipient: { $in: [admin._id, customer._id, otherCustomer._id] },
    });
    await User.deleteMany({ email: /@notif-integration\.test$/ });
    await mongoose.disconnect();
  });

  test("persists notifications, prevents duplicates, and preserves read state", async () => {
    const verificationId = new mongoose.Types.ObjectId();

    await notifyVerificationApproved({ customerId: customer._id, verificationId });
    await notifyVerificationApproved({ customerId: customer._id, verificationId });

    const countAfterDup = await Notification.countDocuments({
      recipient: customer._id,
      type: "VERIFICATION_APPROVED",
      relatedVerificationId: verificationId,
    });
    expect(countAfterDup).toBe(1);

    const listRes = await request(app)
      .get("/api/notifications?page=1&limit=10")
      .set("Authorization", `Bearer ${customerToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.notifications).toHaveLength(1);
    const notifId = listRes.body.data.notifications[0].id;

    // Other user cannot mark it as read
    const forbiddenRes = await request(app)
      .patch(`/api/notifications/${notifId}/read`)
      .set("Authorization", `Bearer ${otherCustomerToken}`);
    expect(forbiddenRes.status).toBe(403);

    // Owner marks it as read
    const readRes = await request(app)
      .patch(`/api/notifications/${notifId}/read`)
      .set("Authorization", `Bearer ${customerToken}`);
    expect(readRes.status).toBe(200);
    expect(readRes.body.data.isRead).toBe(true);

    // Repeated event must not reset isRead to false
    await notifyVerificationApproved({ customerId: customer._id, verificationId });
    const persisted = await Notification.findById(notifId);
    expect(persisted.isRead).toBe(true);
  });

  test("creates Admin notification on submission and customer notification on rejection", async () => {
    const verificationId = new mongoose.Types.ObjectId();
    await notifyVerificationSubmitted({ customer, verificationId });
    await notifyVerificationRejected({
      customerId: customer._id,
      verificationId,
      reason: "Blurry ID",
    });

    const adminNotif = await Notification.findOne({
      recipient: admin._id,
      type: "VERIFICATION_SUBMITTED",
      relatedVerificationId: verificationId,
    });
    expect(adminNotif).toBeTruthy();

    const rejectedNotif = await Notification.findOne({
      recipient: customer._id,
      type: "VERIFICATION_REJECTED",
      relatedVerificationId: verificationId,
    });
    expect(rejectedNotif.message).toContain("Blurry ID");
  });
});
