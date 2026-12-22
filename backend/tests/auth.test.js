import request from "supertest";
import app from "../src/app.js";

describe("Authentication API validation", () => {
  test("rejects incomplete customer registration", async () => {
    const response = await request(app).post("/api/auth/register").send({ email: "bad", password: "short" });
    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Validation failed");
    expect(response.body.errors.length).toBeGreaterThan(0);
  });

  test("rejects invalid login input", async () => {
    const response = await request(app).post("/api/auth/login").send({ email: "bad", password: "" });
    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Validation failed");
  });

  test("protects current-user endpoint", async () => {
    const response = await request(app).get("/api/auth/me");
    expect(response.status).toBe(401);
    expect(response.body).toMatchObject({ success: false, message: "Authentication required", data: null });
  });
});
