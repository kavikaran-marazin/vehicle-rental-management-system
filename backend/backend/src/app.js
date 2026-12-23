import errorMiddleware from "./middleware/errorMiddleware.js";
import express from "express";
import cors from "cors";
import sendResponse from "./utils/apiResponse.js";
import vehicleRoutes from "./modules/vehicles/vehicle.routes.js";

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Health check route
app.get("/api/health", (req, res) => {
  return sendResponse(
    res,
    200,
    "Vehicle Rental Management API is running"
  );
});

app.use("/api/vehicles", vehicleRoutes);

// Error handling middleware
app.use(errorMiddleware);

export default app;
