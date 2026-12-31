import errorMiddleware from "./middleware/errorMiddleware.js";
import express from "express";
import cors from "cors";
import sendResponse from "./utils/apiResponse.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import authRoutes from "./modules/auth/auth.routes.js";
import userRoutes from "./modules/users/user.routes.js";
import verificationRoutes from "./modules/verification/verificationDocument.routes.js";
import inspectionRoutes from "./modules/inspections/vehicleInspection.routes.js";

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/verification-documents", verificationRoutes);
app.use("/api/inspections", inspectionRoutes);

// Health check route
app.get("/api/health", (req, res) => {
  return sendResponse(
    res,
    200,
    "Vehicle Rental Management API is running"
  );
});

// Payment Routes
app.use("/api/payments", paymentRoutes);

// Error handling middleware
app.use(errorMiddleware);

export default app;