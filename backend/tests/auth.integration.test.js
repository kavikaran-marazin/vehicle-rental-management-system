import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import request from "supertest";
import app from "../src/app.js";
import User from "../src/modules/users/user.model.js";

const integration = process.env.MONGO_TEST_URI ? describe : describe.skip;

integration("Authentication and user management (MongoDB integration)", () => {
  let admin;
  let customer;
  let adminToken;
  let customerToken;

  beforeAll(async () => {
    process.env.JWT_SECRET = "integration-test-secret";
    await mongoose.connect(process.env.MONGO_TEST_URI);
    await User.deleteMany({ email: /@auth-integration\.test$/ });
    admin = await User.create({ name: "Integration Admin", email: "admin@auth-integration.test", passwordHash: await bcrypt.hash("AdminPass123", 4), role: "admin" });
    const adminLogin = await request(app).post("/api/auth/login").send({ email: admin.email, password: "AdminPass123" });
    adminToken = adminLogin.body.data.token;
  });

  afterAll(async () => {
    await User.deleteMany({ email: /@auth-integration\.test$/ });
    await mongoose.disconnect();
  });

  test("registers a customer with a bcrypt hash and safe JWT response", async () => {
    const response = await request(app).post("/api/auth/register").send({
      name: "Integration Customer", email: "customer@auth-integration.test", password: "CustomerPass123", customerType: "tourist", role: "admin",
    });
    expect(response.status).toBe(201);
    expect(response.body.data.user.role).toBe("customer");
    expect(response.body.data.user.passwordHash).toBeUndefined();
    expect(response.body.data.token).toBeTruthy();
    customer = await User.findOne({ email: "customer@auth-integration.test" }).select("+passwordHash");
    expect(customer.passwordHash).not.toBe("CustomerPass123");
    expect(await bcrypt.compare("CustomerPass123", customer.passwordHash)).toBe(true);
    customerToken = response.body.data.token;
  });

  test("logs in and returns the authenticated user's profile", async () => {
    const login = await request(app).post("/api/auth/login").send({ email: customer.email, password: "CustomerPass123" });
    expect(login.status).toBe(200);
    expect(login.body.data.user.id).toBe(customer.id);
    const profile = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${login.body.data.token}`);
    expect(profile.status).toBe(200);
    expect(profile.body.data.email).toBe(customer.email);
  });

  test("enforces owner and Admin access for profile and user CRUD", async () => {
    const own = await request(app).get(`/api/users/${customer.id}`).set("Authorization", `Bearer ${customerToken}`);
    expect(own.status).toBe(200);
    const forbidden = await request(app).get(`/api/users/${admin.id}`).set("Authorization", `Bearer ${customerToken}`);
    expect(forbidden.status).toBe(403);
    const updated = await request(app).patch(`/api/users/${customer.id}`).set("Authorization", `Bearer ${customerToken}`).send({ name: "Updated Customer", role: "admin" });
    expect(updated.status).toBe(200);
    expect(updated.body.data.name).toBe("Updated Customer");
    expect(updated.body.data.role).toBe("customer");
    const list = await request(app).get("/api/users").set("Authorization", `Bearer ${adminToken}`);
    expect(list.status).toBe(200);
    expect(list.body.data.some((user) => user.id === customer.id)).toBe(true);
    const deleted = await request(app).delete(`/api/users/${customer.id}`).set("Authorization", `Bearer ${adminToken}`);
    expect(deleted.status).toBe(200);
    expect(await User.findById(customer.id)).toBeNull();
  });

  test("rejects duplicate registration and invalid credentials", async () => {
    const duplicate = await request(app).post("/api/auth/register").send({ name: "Duplicate", email: admin.email, password: "CustomerPass123", customerType: "business" });
    expect(duplicate.status).toBe(409);
    const invalidLogin = await request(app).post("/api/auth/login").send({ email: admin.email, password: "incorrect" });
    expect(invalidLogin.status).toBe(401);
  });
});
