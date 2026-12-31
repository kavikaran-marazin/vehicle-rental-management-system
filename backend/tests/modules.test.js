import { jest } from "@jest/globals";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import request from "supertest";

process.env.JWT_SECRET = "modules-test-secret";

const mockUser = { findById: jest.fn() };
const mockVehicle = { findById: jest.fn(), findByIdAndUpdate: jest.fn() };
const mockBooking = {
  create: jest.fn(),
  find: jest.fn(),
  findOne: jest.fn(),
  findById: jest.fn(),
};
const mockVerification = {
  create: jest.fn(),
  find: jest.fn(),
  findById: jest.fn(),
};
const mockInspection = { create: jest.fn(), find: jest.fn() };
const mockMaintenance = {
  create: jest.fn(),
  find: jest.fn(),
  findById: jest.fn(),
};
const mockNotification = {
  create: jest.fn(),
  find: jest.fn(),
  findById: jest.fn(),
};
const mockTracking = { create: jest.fn(), find: jest.fn() };

jest.unstable_mockModule("../src/models/User.js", () => ({ default: mockUser }));
jest.unstable_mockModule("../src/models/Vehicle.js", () => ({ default: mockVehicle }));
jest.unstable_mockModule("../src/models/Booking.js", () => ({
  default: mockBooking,
  BOOKING_ITEM_STATUSES: ["pending", "approved", "rejected", "cancelled", "returned"],
  BOOKING_STATUSES: ["pending", "approved", "partially_approved", "rejected", "cancelled", "returned"],
}));
jest.unstable_mockModule("../src/models/VerificationDocument.js", () => ({
  default: mockVerification,
  DOCUMENT_TYPES: ["driving_license", "passport", "national_id", "business_registration"],
  VERIFICATION_STATUSES: ["pending", "approved", "rejected"],
}));
jest.unstable_mockModule("../src/models/Inspection.js", () => ({
  default: mockInspection,
  INSPECTION_TYPES: ["pickup", "return"],
}));
jest.unstable_mockModule("../src/models/Maintenance.js", () => ({
  default: mockMaintenance,
  MAINTENANCE_STATUSES: ["scheduled", "in_progress", "completed", "cancelled"],
}));
jest.unstable_mockModule("../src/models/Notification.js", () => ({ default: mockNotification }));
jest.unstable_mockModule("../src/models/Tracking.js", () => ({ default: mockTracking }));

const { default: app } = await import("../src/app.js");

const userId = new mongoose.Types.ObjectId().toString();
const vehicleId = new mongoose.Types.ObjectId().toString();
const bookingId = new mongoose.Types.ObjectId().toString();
const docId = new mongoose.Types.ObjectId().toString();
const notificationId = new mongoose.Types.ObjectId().toString();

const authorizeAs = (role, id = userId) => {
  mockUser.findById.mockResolvedValue({ _id: id, id, role });
  const token = jwt.sign({ sub: id, role }, process.env.JWT_SECRET);
  return { Authorization: `Bearer ${token}` };
};

describe("Bookings, Verification, Inspections, Maintenance, Notifications & Tracking APIs", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("creates a booking for an available vehicle", async () => {
    mockVehicle.findById.mockResolvedValue({
      _id: vehicleId,
      registrationNumber: "ABC-1234",
      rentalPrice: 10000,
      status: "available",
    });
    mockBooking.findOne.mockResolvedValue(null);
    mockBooking.create.mockResolvedValue({
      _id: bookingId,
      customerId: userId,
      totalAmount: 20000,
      status: "pending",
    });

    const res = await request(app)
      .post("/api/bookings")
      .set(authorizeAs("customer"))
      .send({
        bookingItems: [
          {
            vehicleId,
            startDate: "2027-01-05T09:00:00Z",
            endDate: "2027-01-07T09:00:00Z",
          },
        ],
      });

    expect(res.status).toBe(201);
    expect(res.body.data.totalAmount).toBe(20000);
  });

  test("submits and retrieves customer verification status", async () => {
    mockVerification.create.mockResolvedValue({
      _id: docId,
      customerId: userId,
      documentType: "driving_license",
      status: "pending",
    });

    const createRes = await request(app)
      .post("/api/verification/documents")
      .set(authorizeAs("customer"))
      .send({
        documentType: "driving_license",
        documentNumber: "B1234567",
        documentUrl: "https://example.com/license.jpg",
      });

    expect(createRes.status).toBe(201);

    mockVerification.find.mockReturnValue({
      sort: jest.fn().mockResolvedValue([{ _id: docId, status: "pending" }]),
    });

    const statusRes = await request(app)
      .get("/api/verification/status")
      .set(authorizeAs("customer"));

    expect(statusRes.status).toBe(200);
    expect(statusRes.body.data.overallStatus).toBe("pending");
  });

  test("forbids customer from creating inspections or maintenance", async () => {
    const inspRes = await request(app)
      .post("/api/inspections")
      .set(authorizeAs("customer"))
      .send({ bookingId, vehicleId, mileage: 12000, fuelLevel: 80 });

    const maintRes = await request(app)
      .post("/api/maintenance")
      .set(authorizeAs("customer"))
      .send({ vehicleId, title: "Oil change" });

    expect(inspRes.status).toBe(403);
    expect(maintRes.status).toBe(403);
  });

  test("allows staff to create inspection and maintenance record", async () => {
    mockBooking.findById.mockResolvedValue({ _id: bookingId, customerId: userId });
    mockVehicle.findById.mockResolvedValue({ _id: vehicleId, status: "available" });
    mockInspection.create.mockResolvedValue({ _id: docId, bookingId, vehicleId, mileage: 12000 });
    mockMaintenance.create.mockResolvedValue({ _id: docId, vehicleId, title: "Oil change" });

    const inspRes = await request(app)
      .post("/api/inspections")
      .set(authorizeAs("staff"))
      .send({ bookingId, vehicleId, mileage: 12000, fuelLevel: 80 });

    const maintRes = await request(app)
      .post("/api/maintenance")
      .set(authorizeAs("staff"))
      .send({ vehicleId, title: "Oil change" });

    expect(inspRes.status).toBe(201);
    expect(maintRes.status).toBe(201);
  });

  test("marks notification as read for owner", async () => {
    const saveMock = jest.fn().mockResolvedValue(true);
    mockNotification.findById.mockResolvedValue({
      _id: notificationId,
      userId,
      isRead: false,
      save: saveMock,
    });

    const res = await request(app)
      .patch(`/api/notifications/${notificationId}/read`)
      .set(authorizeAs("customer"));

    expect(res.status).toBe(200);
    expect(saveMock).toHaveBeenCalled();
  });

  test("retrieves tracking info for booking owner", async () => {
    mockBooking.findById.mockResolvedValue({ _id: bookingId, customerId: userId });
    mockTracking.find.mockReturnValue({
      sort: jest.fn().mockResolvedValue([{ bookingId, latitude: 6.9271, longitude: 79.8612 }]),
    });

    const res = await request(app)
      .get(`/api/tracking/${bookingId}`)
      .set(authorizeAs("customer"));

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
  });
});