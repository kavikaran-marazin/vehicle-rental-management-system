import { Router } from "express";
import authenticate from "../../middleware/authenticate.js";
import authorizeRoles from "../../middleware/authorizeRoles.js";
import {
  createInspection,
  getInspections,
  updateInspection,
  deleteInspection,
} from "./vehicleInspection.controller.js";

const router = Router();

// Only logged-in staff and admin can use inspections
router.use(authenticate, authorizeRoles("admin", "staff"));

router.post("/", createInspection);
router.get("/", getInspections);
router.put("/:id", updateInspection);
router.delete("/:id", deleteInspection);

export default router;