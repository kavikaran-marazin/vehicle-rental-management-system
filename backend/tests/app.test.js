
import request from "supertest";
import app from "../src/app.js";

describe("Health Check API", () => {
  test("should return API running status", async () => {
    const response = await request(app)
      .get("/api/health");

    expect(response.status).toBe(200);

    expect(response.body).toEqual({
      success: true,
      message: "Vehicle Rental Management API is running",
      data: null
    });
  });
});
