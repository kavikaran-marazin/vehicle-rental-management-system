import { jest } from "@jest/globals";
import request from "supertest";
import jwt from "jsonwebtoken";
import app from "../src/app.js";
import User from "../src/models/User.js";
import Inspection from "../src/models/Inspection.js";

process.env.JWT_SECRET = "test_secret";
const id = "111111111111111111111111";
const url = `/api/inspections/${id}`;

const login = (role) => {
  jest.spyOn(User, "findById").mockResolvedValue({ _id: id, role });
  return `Bearer ${jwt.sign({ sub: id }, process.env.JWT_SECRET)}`;
};

afterEach(() => jest.restoreAllMocks());

test("staff can update an inspection", async () => {
  jest.spyOn(Inspection, "findById").mockResolvedValue({ async save() {} });
  const res = await request(app).put(url).set("Authorization", login("staff")).send({ mileage: 500 });
  expect(res.status).toBe(200);
  expect(res.body.data.mileage).toBe(500);
});

test("fuel level above 100 is rejected", async () => {
  const res = await request(app).put(url).set("Authorization", login("staff")).send({ fuelLevel: 150 });
  expect(res.status).toBe(400);
});

test("customer cannot delete an inspection", async () => {
  const res = await request(app).delete(url).set("Authorization", login("customer"));
  expect(res.status).toBe(403);
});

test("staff can delete an inspection", async () => {
  jest.spyOn(Inspection, "findByIdAndDelete").mockResolvedValue({});
  const res = await request(app).delete(url).set("Authorization", login("staff"));
  expect(res.status).toBe(200);
});