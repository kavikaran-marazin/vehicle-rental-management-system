import { Router } from "express";
import { body } from "express-validator";
import validateRequest from "../middleware/validateRequest.js";
import authenticate from "../middleware/authenticate.js";
import {
  getCurrentUser,
  login,
  logout,
  register,
} from "../controllers/authController.js";

const router = Router();
const credentials = [
  body("email").isEmail().normalizeEmail(),
  body("password").isString().isLength({ min: 8 }),
];

router.post(
  "/register",
  [
    body("name").trim().notEmpty(),
    ...credentials,
    body("customerType").isIn(["tourist", "business"]),
    body("phone").optional().isString(),
    validateRequest,
  ],
  register
);

router.post(
  "/login",
  [
    ...credentials.slice(0, 1),
    body("password").isString().notEmpty(),
    validateRequest,
  ],
  login
);

router.get("/me", authenticate, getCurrentUser);
router.post("/logout", authenticate, logout);

export default router;