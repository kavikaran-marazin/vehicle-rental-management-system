import { body, param, query } from "express-validator";

const categoryValues = ["sedan", "hatchback", "van"];
const transmissionValues = ["automatic", "manual"];
const fuelTypeValues = ["petrol", "diesel", "electric", "hybrid"];
const statusValues = ["available", "rented", "maintenance", "inactive"];

export const vehicleIdValidator = [
    param("id").isMongoId().withMessage("Invalid vehicle ID")
];

export const createVehicleValidator = [
    body().custom((value) => {
        const allowedFields = ["registrationNumber", "category", "make", "model", "seats", "transmission", "fuelType", "rentalPrice", "status", "images"];
        const unknownFields = Object.keys(value).filter((field) => !allowedFields.includes(field));
        if (unknownFields.length > 0) {
            throw new Error(`Unknown field(s): ${unknownFields.join(", ")}`);
        }
        return true;
    }),
    body("registrationNumber")
        .trim()
        .notEmpty().withMessage("Registration number is required")
        .isLength({ min: 3, max: 20 }).withMessage("Registration number must contain 3 to 20 characters")
        .customSanitizer((value) => value.toUpperCase()),
    body("category").isIn(categoryValues).withMessage("Invalid category"),
    body("make").trim().notEmpty().withMessage("Make is required").isLength({ max: 50 }),
    body("model").trim().notEmpty().withMessage("Model is required").isLength({ max: 50 }),
    body("seats").isInt({ min: 1, max: 100 }).withMessage("Seats must be a whole number between 1 and 100"),
    body("transmission").isIn(transmissionValues).withMessage("Invalid transmission"),
    body("fuelType").isIn(fuelTypeValues).withMessage("Invalid fuel type"),
    body("rentalPrice").isFloat({ min: 0 }).withMessage("Rental price must be zero or greater"),
    body("status").optional().isIn(statusValues).withMessage("Invalid status"),
    body("images").optional().isArray().withMessage("Images must be an array"),
    body("images.*").optional().isURL({ protocols: ["http", "https"], require_protocol: true }).withMessage("Invalid image URL")
];

export const updateVehicleValidator = [
    param("id").isMongoId().withMessage("Invalid vehicle ID"),
    body().custom((value) => {
        const allowedFields = ["registrationNumber", "category", "make", "model", "seats", "transmission", "fuelType", "rentalPrice", "status", "images"];
        const unknownFields = Object.keys(value).filter((field) => !allowedFields.includes(field));
        if (unknownFields.length > 0) {
            throw new Error(`Unknown field(s): ${unknownFields.join(", ")}`);
        }
        return true;
    }),
    body().custom((value) => {
        if (!value || Object.keys(value).length === 0) {
            throw new Error("At least one field is required for update");
        }
        return true;
    }),
    body("registrationNumber").optional().trim().isLength({ min: 3, max: 20 }).withMessage("Registration number must contain 3 to 20 characters").customSanitizer((value) => value.toUpperCase()),
    body("category").optional().isIn(categoryValues).withMessage("Invalid category"),
    body("make").optional().trim().notEmpty().withMessage("Make cannot be empty").isLength({ max: 50 }),
    body("model").optional().trim().notEmpty().withMessage("Model cannot be empty").isLength({ max: 50 }),
    body("seats").optional().isInt({ min: 1, max: 100 }).withMessage("Seats must be a whole number between 1 and 100"),
    body("transmission").optional().isIn(transmissionValues).withMessage("Invalid transmission"),
    body("fuelType").optional().isIn(fuelTypeValues).withMessage("Invalid fuel type"),
    body("rentalPrice").optional().isFloat({ min: 0 }).withMessage("Rental price must be zero or greater"),
    body("status").optional().isIn(statusValues).withMessage("Invalid status"),
    body("images").optional().isArray().withMessage("Images must be an array"),
    body("images.*").optional().isURL({ protocols: ["http", "https"], require_protocol: true }).withMessage("Invalid image URL")
];

export const listVehiclesValidator = [
    query("search").optional().trim().isLength({ min: 1, max: 100 }).withMessage("Search must contain 1 to 100 characters"),
    query("make").optional().trim().isLength({ min: 1, max: 50 }).withMessage("Make must contain 1 to 50 characters"),
    query("model").optional().trim().isLength({ min: 1, max: 50 }).withMessage("Model must contain 1 to 50 characters"),
    query("category").optional().isIn(categoryValues).withMessage("Invalid category"),
    query("transmission").optional().isIn(transmissionValues).withMessage("Invalid transmission"),
    query("fuelType").optional().isIn(fuelTypeValues).withMessage("Invalid fuel type"),
    query("status").optional().isIn(statusValues).withMessage("Invalid status")
];
