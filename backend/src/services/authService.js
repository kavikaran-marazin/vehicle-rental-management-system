import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { publicUser } from "./userService.js";

const createHttpError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const createToken = (user) => {
  if (!process.env.JWT_SECRET) {
    throw createHttpError(500, "Authentication is not configured");
  }
  return jwt.sign(
    { sub: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "1d" }
  );
};

export const registerCustomer = async ({ name, email, password, customerType, phone }) => {
  if (!process.env.JWT_SECRET) {
    throw createHttpError(500, "Authentication is not configured");
  }
  if (await User.exists({ email })) {
    throw createHttpError(409, "An account with this email already exists");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({
    name,
    email,
    passwordHash,
    role: "customer",
    customerType,
    phone,
  });

  return { token: createToken(user), user: publicUser(user) };
};

export const loginUser = async ({ email, password }) => {
  const user = await User.findOne({ email }).select("+passwordHash");
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw createHttpError(401, "Invalid email or password");
  }

  return { token: createToken(user), user: publicUser(user) };
};