import { jest } from "@jest/globals";
import request from "supertest";
import jwt from "jsonwebtoken";
import app from "../src/app.js";
import User from "../src/modules/users/user.model.js";
import VerificationDocument from "../src/modules/verification/verificationDocument.model.js";
import VehicleInspection from "../src/modules/inspections/vehicleInspection.model.js";

process.env.JWT_SECRET = "test_secret";
const id = "111111111111111111111111";

// Pretend to be logged in, without using a real database
const loginAs = (role) => {
  jest.spyOn(User, "findById").mockResolvedValue({ _id: id, role });
  return `Bearer ${jwt.sign({ sub: id }, process.env.JWT_SECRET)}`;
};

afterEach(() => jest.restoreAllMocks());

test("rejects a user who is not logged in", async () => {
  const res = await request(app).get("/api/verification-documents");
  expect(res.status).toBe(401);
});

test("customer cannot approve a document", async () => {
  const res = await request(app)
    .patch(`/api/verification-documents/${id}/review`)
    .set("Authorization", loginAs("customer"))
    .send({ verificationStatus: "approved" });
  expect(res.status).toBe(403);
});

test("staff cannot use an unknown status", async () => {
  const res = await request(app)
    .patch(`/api/verification-documents/${id}/review`)
    .set("Authorization", loginAs("staff"))
    .send({ verificationStatus: "maybe" });
  expect(res.status).toBe(400);
});

test("approved document cannot be changed", async () => {
  jest.spyOn(VerificationDocument, "findOne").mockResolvedValue({ verificationStatus: "approved" });
  const res = await request(app)
    .put(`/api/verification-documents/${id}`)
    .set("Authorization", loginAs("customer"))
    .send({ fileReference: "new.jpg" });
  expect(res.status).toBe(409);
});

test("inspector is taken from the login, not from the request", async () => {
  jest.spyOn(VehicleInspection, "create").mockImplementation(async (data) => data);
  const res = await request(app)
    .post("/api/inspections")
    .set("Authorization", loginAs("staff"))
    .send({ bookingId: id, vehicleId: id, condition: "good", inspectedBy: "someone-else" });
  expect(res.status).toBe(201);
  expect(res.body.data.inspectedBy).toBe(id);
});

test("inspection model rejects an unknown condition", () => {
  const error = new VehicleInspection({ condition: "broken" }).validateSync();
  expect(error.errors.condition).toBeDefined();
});