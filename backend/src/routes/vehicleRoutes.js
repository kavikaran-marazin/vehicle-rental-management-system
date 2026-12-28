import express from "express";
import validateRequest from "../middleware/validateRequest.js";
import authenticate from "../middleware/authenticate.js";
import authorizeRoles from "../middleware/authorizeRoles.js";
import {
    addVehicle,
    deleteVehicle,
    getAllVehicles,
    getVehicleById,
    updateVehicle
} from "../controllers/vehicleController.js";
import {
    createVehicleValidator,
    listVehiclesValidator,
    updateVehicleValidator,
    vehicleIdValidator
} from "../validators/vehicleValidator.js";

const router = express.Router();

router.get("/", listVehiclesValidator, validateRequest, getAllVehicles);
router.get("/:id", vehicleIdValidator, validateRequest, getVehicleById);
router.post("/", authenticate, authorizeRoles("admin", "staff"), createVehicleValidator, validateRequest, addVehicle);
router.patch("/:id", authenticate, authorizeRoles("admin", "staff"), updateVehicleValidator, validateRequest, updateVehicle);
router.delete("/:id", authenticate, authorizeRoles("admin"), vehicleIdValidator, validateRequest, deleteVehicle);

export default router;
