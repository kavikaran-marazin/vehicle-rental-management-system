import express from "express";
import authenticate from "../middleware/authenticate.js";
import authorizeRoles from "../middleware/authorizeRoles.js";
import validateRequest from "../middleware/validateRequest.js";
import {
  createMaintenance,
  listMaintenance,
  updateMaintenance,
} from "../controllers/maintenanceController.js";
import {
  createMaintenanceValidator,
  listMaintenanceValidator,
  updateMaintenanceValidator,
} from "../validators/maintenanceValidator.js";

const router = express.Router();

router.use(authenticate);
router.use(authorizeRoles("staff", "admin"));

router.post("/", createMaintenanceValidator, validateRequest, createMaintenance);
router.get("/", listMaintenanceValidator, validateRequest, listMaintenance);
router.patch("/:id", updateMaintenanceValidator, validateRequest, updateMaintenance);

export default router;