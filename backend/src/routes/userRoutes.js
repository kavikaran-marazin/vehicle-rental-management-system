import { Router } from "express";
import { body, param } from "express-validator";
import authenticate from "../middleware/authenticate.js";
import authorizeRoles from "../middleware/authorizeRoles.js";
import validateRequest from "../middleware/validateRequest.js";
import {
  deleteUser,
  getUserById,
  listUsers,
  updateUser,
} from "../controllers/userController.js";

const router = Router();
router.use(authenticate);

router.get("/", authorizeRoles("admin"), listUsers);
router.get("/:id", [param("id").isMongoId(), validateRequest], getUserById);
router.patch(
  "/:id",
  [
    param("id").isMongoId(),
    body("name").optional().trim().notEmpty(),
    body("email").optional().isEmail().normalizeEmail(),
    body("phone").optional().isString(),
    body("customerType").optional().isIn(["tourist", "business"]),
    validateRequest,
  ],
  updateUser
);
router.delete("/:id", authorizeRoles("admin"), [param("id").isMongoId(), validateRequest], deleteUser);

export default router;