import jwt from "jsonwebtoken";
import User from "../modules/users/user.model.js";

export default async function authenticate(req, res, next) {
  try {
    const header = req.get("authorization");
    const token = header?.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) return res.status(401).json({ success: false, message: "Authentication required", data: null });
    if (!process.env.JWT_SECRET) return res.status(500).json({ success: false, message: "Authentication is not configured", data: null });
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.sub);
    if (!user) return res.status(401).json({ success: false, message: "Invalid authentication token", data: null });
    req.user = user;
    next();
  } catch (error) {
    if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
      return res.status(401).json({ success: false, message: "Invalid or expired authentication token", data: null });
    }
    return next(error);
  }
}
