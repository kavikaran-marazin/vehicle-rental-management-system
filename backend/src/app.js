
import express from "express";
import cors from "cors";
import sendResponse from "./utils/apiResponse.js";
import errorMiddleware from "./middleware/errorMiddleware.js";

// Authentication & User Management
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";

// Other Team Modules
import vehicleRoutes from "./routes/vehicleRoutes.js";
import bookingRoutes from "./routes/bookingRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import verificationRoutes from "./routes/verificationRoutes.js";
import inspectionRoutes from "./routes/inspectionRoutes.js";
import maintenanceRoutes from "./routes/maintenanceRoutes.js";
import trackingRoutes from "./routes/trackingRoutes.js";

// Notifications
import notificationRoutes from "./routes/notificationRoutes.js";

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Health Check
app.get("/api/health", (req, res) => {
  return sendResponse(
    res,
    200,
    "Vehicle Rental Management API is running"
  );
});

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/vehicles", vehicleRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/verification", verificationRoutes);
app.use("/api/inspections", inspectionRoutes);
app.use("/api/maintenance", maintenanceRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/tracking", trackingRoutes);

// Error Handling
app.use(errorMiddleware);

export default app;
