import { jest } from "@jest/globals";
import request from "supertest";
import jwt from "jsonwebtoken";
import app from "../src/app.js";
import User from "../src/models/User.js";
import VerificationDocument from "../src/models/VerificationDocument.js";

process.env.JWT_SECRET = "test_secret";
const id = "111111111111111111111111";
const url = `/api/verification/documents/${id}`;
const newDocument = {
  documentType: "passport",
  documentNumber: "TEST123",
  documentUrl: "https://example.com/test.jpg",
};

// Pretend to be a logged-in customer, without a real database
const login = () => {
  jest.spyOn(User, "findById").mockResolvedValue({ _id: id, role: "customer" });
  return `Bearer ${jwt.sign({ sub: id }, process.env.JWT_SECRET)}`;
};

// A pretend saved document
const fakeDocument = (status) => ({
  status,
  set(values) { Object.assign(this, values); },
  async save() { return this; },
});

afterEach(() => jest.restoreAllMocks());

test("customer can edit a pending document", async () => {
  jest.spyOn(VerificationDocument, "findOne").mockResolvedValue(fakeDocument("pending"));
  const res = await request(app).put(url).set("Authorization", login()).send(newDocument);
  expect(res.status).toBe(200);
  expect(res.body.data.documentNumber).toBe("TEST123");
});

test("approved document cannot be edited", async () => {
  jest.spyOn(VerificationDocument, "findOne").mockResolvedValue(fakeDocument("approved"));
  const res = await request(app).put(url).set("Authorization", login()).send(newDocument);
  expect(res.status).toBe(409);
});

test("customer can delete their own document", async () => {
  const remove = jest.spyOn(VerificationDocument, "findOneAndDelete").mockResolvedValue({});
  const res = await request(app).delete(url).set("Authorization", login());
  expect(res.status).toBe(200);
  expect(remove).toHaveBeenCalledWith({ _id: id, customerId: id });
});

test("deleting a missing document gives 404", async () => {
  jest.spyOn(VerificationDocument, "findOneAndDelete").mockResolvedValue(null);
  const res = await request(app).delete(url).set("Authorization", login());
  expect(res.status).toBe(404);
});