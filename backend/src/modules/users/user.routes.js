import { Router } from "express";
import { body, param } from "express-validator";
import authenticate from "../../middleware/authenticate.js";
import authorizeRoles from "../../middleware/authorizeRoles.js";
import validateRequest from "../../middleware/validateRequest.js";
import sendResponse from "../../utils/apiResponse.js";
import { deleteUser, getUser, listUsers, updateUser } from "./user.service.js";

const router = Router();
router.use(authenticate);
router.get("/", authorizeRoles("admin"), async (_req, res, next) => {
  try { return sendResponse(res, 200, "Users retrieved successfully", await listUsers()); } catch (error) { return next(error); }
});
router.get("/:id", [param("id").isMongoId(), validateRequest], async (req, res, next) => {
  try {
    if (req.user.role !== "admin" && req.user._id.toString() !== req.params.id) return sendResponse(res, 403, "You are not authorised to view this user");
    const user = await getUser(req.params.id);
    return user ? sendResponse(res, 200, "User retrieved successfully", user) : sendResponse(res, 404, "User not found");
  } catch (error) { return next(error); }
});
router.patch("/:id", [param("id").isMongoId(), body("name").optional().trim().notEmpty(), body("email").optional().isEmail().normalizeEmail(), body("phone").optional().isString(), body("customerType").optional().isIn(["tourist", "business"]), validateRequest], async (req, res, next) => {
  try {
    if (req.user.role !== "admin" && req.user._id.toString() !== req.params.id) return sendResponse(res, 403, "You are not authorised to update this user");
    const user = await updateUser(req.params.id, req.body);
    return user ? sendResponse(res, 200, "User updated successfully", user) : sendResponse(res, 404, "User not found");
  } catch (error) { return next(error); }
});
router.delete("/:id", authorizeRoles("admin"), [param("id").isMongoId(), validateRequest], async (req, res, next) => {
  try {
    const user = await deleteUser(req.params.id);
    return user ? sendResponse(res, 200, "User deleted successfully") : sendResponse(res, 404, "User not found");
  } catch (error) { return next(error); }
});
export default router;
