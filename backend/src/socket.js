import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import User from "./modules/users/user.model.js";

let io;

export function initSocket(server) {
  io = new Server(server, { cors: { origin: "*" } });

  // Only logged-in users can connect
  io.use(async (socket, next) => {
    try {
      const payload = jwt.verify(socket.handshake.auth.token, process.env.JWT_SECRET);
      const user = await User.findById(payload.sub);
      if (!user) throw new Error("User not found");
      socket.join(String(user._id));
      if (["admin", "staff"].includes(user.role)) socket.join("staff");
      next();
    } catch {
      next(new Error("Authentication required"));
    }
  });
}

// Tell the document owner and staff that something changed
export function documentsChanged(userId) {
  io?.to([String(userId), "staff"]).emit("documents:changed");
}