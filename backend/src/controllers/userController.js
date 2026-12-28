import sendResponse from "../utils/apiResponse.js";
import {
  deleteUser as removeUser,
  getUser as findUserById,
  listUsers as findAllUsers,
  updateUser as modifyUser,
} from "../services/userService.js";

export const listUsers = async (_req, res, next) => {
  try {
    const users = await findAllUsers();
    return sendResponse(res, 200, "Users retrieved successfully", users);
  } catch (error) {
    return next(error);
  }
};

export const getUserById = async (req, res, next) => {
  try {
    if (req.user.role !== "admin" && req.user._id.toString() !== req.params.id) {
      return sendResponse(res, 403, "You are not authorised to view this user");
    }
    const user = await findUserById(req.params.id);
    return user
      ? sendResponse(res, 200, "User retrieved successfully", user)
      : sendResponse(res, 404, "User not found");
  } catch (error) {
    return next(error);
  }
};

export const updateUser = async (req, res, next) => {
  try {
    if (req.user.role !== "admin" && req.user._id.toString() !== req.params.id) {
      return sendResponse(res, 403, "You are not authorised to update this user");
    }
    const user = await modifyUser(req.params.id, req.body);
    return user
      ? sendResponse(res, 200, "User updated successfully", user)
      : sendResponse(res, 404, "User not found");
  } catch (error) {
    return next(error);
  }
};

export const deleteUser = async (req, res, next) => {
  try {
    const user = await removeUser(req.params.id);
    return user
      ? sendResponse(res, 200, "User deleted successfully")
      : sendResponse(res, 404, "User not found");
  } catch (error) {
    return next(error);
  }
};