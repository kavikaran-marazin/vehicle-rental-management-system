import { jest } from "@jest/globals";
import mongoose from "mongoose";
import request from "supertest";

const mockCreate = jest.fn();
const mockFind = jest.fn();
const mockFindById = jest.fn();

const MockPayment = {
  create: mockCreate,
  find: mockFind,
  findById: mockFindById
};

jest.unstable_mockModule("../src/models/Payment.js", () => ({
  default: MockPayment,
  SUPPORTED_CURRENCIES: ["LKR", "USD"],
  PAYMENT_METHODS: ["card", "cash", "bank_transfer"],
  PAYMENT_STATUSES: ["pending", "completed", "failed", "refunded"],
  ALLOWED_STATUS_TRANSITIONS: {
    pending: ["completed", "failed"],
    completed: ["refunded"],
    failed: ["pending"],
    refunded: []
  }
}));

const { default: app } = await import("../src/app.js");

const customerId = new mongoose.Types.ObjectId().toString();
const otherCustomerId = new mongoose.Types.ObjectId().toString();
const bookingId = new mongoose.Types.ObjectId().toString();
const paymentId = new mongoose.Types.ObjectId().toString();

describe("Payment Management API", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("returns 401 when unauthenticated", async () => {
    const res = await request(app).post("/api/payments").send({
      bookingId,
      amount: 15000,
      paymentMethod: "card"
    });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test("creates a payment record for authenticated customer", async () => {
    const createdPayment = {
      _id: paymentId,
      bookingId,
      customerId,
      amount: 15000,
      currency: "LKR",
      paymentMethod: "card",
      paymentStatus: "pending",
      transactionReference: "PAY-123"
    };
    mockCreate.mockResolvedValue(createdPayment);

    const res = await request(app)
      .post("/api/payments")
      .set("x-user-id", customerId)
      .set("x-user-role", "customer")
      .send({
        bookingId,
        amount: 15000,
        currency: "LKR",
        paymentMethod: "card"
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data._id).toBe(paymentId);
    expect(mockCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        bookingId,
        customerId,
        amount: 15000,
        currency: "LKR",
        paymentMethod: "card",
        paymentStatus: "pending"
      })
    );
  });

  test("returns 400 for invalid amount or invalid paymentMethod", async () => {
    const res = await request(app)
      .post("/api/payments")
      .set("x-user-id", customerId)
      .set("x-user-role", "customer")
      .send({
        bookingId,
        amount: -50,
        paymentMethod: "crypto"
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe("Validation failed");
    expect(Array.isArray(res.body.errors)).toBe(true);
  });

  test("retrieves payments by bookingId for customer", async () => {
    const sortMock = jest.fn().mockResolvedValue([
      { _id: paymentId, bookingId, customerId, amount: 15000 }
    ]);
    mockFind.mockReturnValue({ sort: sortMock });

    const res = await request(app)
      .get(`/api/payments/booking/${bookingId}`)
      .set("x-user-id", customerId)
      .set("x-user-role", "customer");

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveLength(1);
    expect(mockFind).toHaveBeenCalledWith({ bookingId, customerId });
  });

  test("denies customer from viewing another customer's payment by id", async () => {
    mockFindById.mockResolvedValue({
      _id: paymentId,
      bookingId,
      customerId: otherCustomerId,
      amount: 15000
    });

    const res = await request(app)
      .get(`/api/payments/${paymentId}`)
      .set("x-user-id", customerId)
      .set("x-user-role", "customer");

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  test("forbids customer from updating payment status", async () => {
    const res = await request(app)
      .patch(`/api/payments/${paymentId}/status`)
      .set("x-user-id", customerId)
      .set("x-user-role", "customer")
      .send({ paymentStatus: "completed" });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  test("allows admin to transition payment status from pending to completed", async () => {
    const saveMock = jest.fn().mockResolvedValue(true);
    const paymentDoc = {
      _id: paymentId,
      bookingId,
      customerId,
      amount: 15000,
      paymentStatus: "pending",
      paidAt: null,
      save: saveMock
    };
    mockFindById.mockResolvedValue(paymentDoc);

    const res = await request(app)
      .patch(`/api/payments/${paymentId}/status`)
      .set("x-user-id", otherCustomerId)
      .set("x-user-role", "admin")
      .send({ paymentStatus: "completed" });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(paymentDoc.paymentStatus).toBe("completed");
    expect(paymentDoc.paidAt).toBeInstanceOf(Date);
    expect(saveMock).toHaveBeenCalled();
  });

  test("rejects invalid status transition from refunded to pending", async () => {
    mockFindById.mockResolvedValue({
      _id: paymentId,
      paymentStatus: "refunded",
      save: jest.fn()
    });

    const res = await request(app)
      .patch(`/api/payments/${paymentId}/status`)
      .set("x-user-id", otherCustomerId)
      .set("x-user-role", "admin")
      .send({ paymentStatus: "pending" });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});
