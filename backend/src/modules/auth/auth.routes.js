import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { body } from "express-validator";
import User from "../users/user.model.js";
import { publicUser } from "../users/user.service.js";
import validateRequest from "../../middleware/validateRequest.js";
import authenticate from "../../middleware/authenticate.js";
import sendResponse from "../../utils/apiResponse.js";

const router = Router();
const credentials = [body("email").isEmail().normalizeEmail(), body("password").isString().isLength({ min: 8 })];
const createToken = (user) => {
  if (!process.env.JWT_SECRET) throw Object.assign(new Error("Authentication is not configured"), { statusCode: 500 });
  return jwt.sign({ sub: user._id.toString(), role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "1d" });
};

router.post("/register", [body("name").trim().notEmpty(), ...credentials, body("customerType").isIn(["tourist", "business"]), body("phone").optional().isString(), validateRequest], async (req, res, next) => {
  try {
    if (!process.env.JWT_SECRET) return sendResponse(res, 500, "Authentication is not configured");
    const { name, email, password, customerType, phone } = req.body;
    if (await User.exists({ email })) return sendResponse(res, 409, "An account with this email already exists");
    const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 12), role: "customer", customerType, phone });
    return sendResponse(res, 201, "Customer registered successfully", { token: createToken(user), user: publicUser(user) });
  } catch (error) { return next(error); }
});

router.post("/login", [...credentials.slice(0, 1), body("password").isString().notEmpty(), validateRequest], async (req, res, next) => {
  try {
    const user = await User.findOne({ email: req.body.email }).select("+passwordHash");
    if (!user || !(await bcrypt.compare(req.body.password, user.passwordHash))) return sendResponse(res, 401, "Invalid email or password");
    return sendResponse(res, 200, "Login successful", { token: createToken(user), user: publicUser(user) });
  } catch (error) { return next(error); }
});

router.get("/me", authenticate, (req, res) => sendResponse(res, 200, "Current user retrieved successfully", publicUser(req.user)));
router.post("/logout", authenticate, (_req, res) => sendResponse(res, 200, "Logged out successfully"));

export default router;
