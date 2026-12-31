import sendResponse from "../utils/apiResponse.js";
import * as authService from "../services/authService.js";
import { publicUser } from "../services/userService.js";

export const register = async (req, res, next) => {
  try {
    const result = await authService.registerCustomer(req.body);
    return sendResponse(res, 201, "Customer registered successfully", result);
  } catch (error) {
    return next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const result = await authService.loginUser(req.body);
    return sendResponse(res, 200, "Login successful", result);
  } catch (error) {
    return next(error);
  }
};

export const getCurrentUser = (req, res) => {
  return sendResponse(res, 200, "Current user retrieved successfully", publicUser(req.user));
};

export const logout = (_req, res) => {
  return sendResponse(res, 200, "Logged out successfully");
};