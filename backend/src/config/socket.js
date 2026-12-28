import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import User from "../modules/users/user.model.js";

export const SOCKET_EVENTS = Object.freeze({
  BOOKING_STATUS_UPDATED: "booking:statusUpdated",
  VERIFICATION_STATUS_UPDATED: "verification:statusUpdated",
  NOTIFICATION_NEW: "notification:new",
  TRACKING_LOCATION_UPDATED: "tracking:locationUpdated",
});

let ioInstance = null;

/**
 * Extract a bearer token from Socket.IO handshake auth or authorization header.
 */
const extractHandshakeToken = (handshake) => {
  const authToken = handshake?.auth?.token;
  if (typeof authToken === "string" && authToken.trim()) {
    return authToken.startsWith("Bearer ") ? authToken.slice(7).trim() : authToken.trim();
  }

  const header = handshake?.headers?.authorization;
  if (typeof header === "string" && header.startsWith("Bearer ")) {
    return header.slice(7).trim();
  }

  return null;
};

/**
 * Socket.IO authentication middleware matching REST JWT verification.
 */
export const authenticateSocket = async (socket, next) => {
  try {
    const token = extractHandshakeToken(socket.handshake);
    if (!token) {
      return next(new Error("Authentication required"));
    }

    if (!process.env.JWT_SECRET) {
      return next(new Error("Authentication is not configured"));
    }

    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.sub);
    if (!user) {
      return next(new Error("Invalid authentication token"));
    }

    socket.user = user;
    return next();
  } catch (error) {
    if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
      return next(new Error("Invalid or expired authentication token"));
    }
    return next(error);
  }
};

/**
 * Initialize Socket.IO on an existing HTTP server and register room scoping.
 */
export const initSocket = (httpServer) => {
  const allowedOrigin = process.env.CLIENT_ORIGIN
    ? process.env.CLIENT_ORIGIN.split(",").map((origin) => origin.trim())
    : "*";

  const io = new Server(httpServer, {
    cors: {
      origin: allowedOrigin,
      methods: ["GET", "POST"],
    },
  });

  io.use(authenticateSocket);

  io.on("connection", (socket) => {
    const userId = socket.user._id?.toString() || socket.user.id;
    if (userId) {
      socket.join(`user:${userId}`);
    }
    if (socket.user.role) {
      socket.join(`role:${socket.user.role}`);
    }
  });

  ioInstance = io;
  return io;
};

/**
 * Return the active Socket.IO server instance, or null if not initialized.
 */
export const getIO = () => ioInstance;

/**
 * Emit an event to a specific user's private room.
 */
export const emitToUser = (userId, event, payload) => {
  if (!ioInstance || !userId) return false;
  ioInstance.to(`user:${userId.toString()}`).emit(event, payload);
  return true;
};

/**
 * Emit an event to one or more role rooms (e.g. ["admin", "staff"]).
 */
export const emitToRoles = (roles, event, payload) => {
  if (!ioInstance || !Array.isArray(roles) || roles.length === 0) return false;
  let target = ioInstance;
  for (const role of roles) {
    target = target.to(`role:${role}`);
  }
  target.emit(event, payload);
  return true;
};
