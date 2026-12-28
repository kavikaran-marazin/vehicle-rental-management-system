import errorMiddleware from "./middleware/errorMiddleware.js";
import express from "express";
import cors from "cors";
import sendResponse from "./utils/apiResponse.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import vehicleRoutes from "./routes/vehicleRoutes.js";

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);

// Health check route
app.get("/api/health", (req, res) => {
  return sendResponse(
    res,
    200,
    "Vehicle Rental Management API is running"
  );
});

// Payment & Vehicle Routes
app.use("/api/payments", paymentRoutes);
app.use("/api/vehicles", vehicleRoutes);

// Error handling middleware
app.use(errorMiddleware);

export default app;