import mongoose from "mongoose";

const vehicleSchema = new mongoose.Schema(
    {
        registrationNumber: {
            type: String,
            required: [true, "Registration number is required"],
            unique: true,
            trim: true,
            uppercase: true,
            minlength: [3, "Registration number must be at least 3 characters"],
            maxlength: [20, "Registration number must not exceed 20 characters"]
        },
        category: {
            type: String,
            required: [true, "Category is required"],
            enum: {
                values: ["sedan", "hatchback", "van"],
                message: "Category must be sedan, hatchback or van"
            }
        },
        make: {
            type: String,
            required: [true, "Make is required"],
            trim: true,
            maxlength: [50, "Make must not exceed 50 characters"]
        },
        model: {
            type: String,
            required: [true, "Model is required"],
            trim: true,
            maxlength: [50, "Model must not exceed 50 characters"]
        },
        seats: {
            type: Number,
            required: [true, "Seat count is required"],
            min: [1, "Seat count must be at least 1"],
            max: [100, "Seat count must not exceed 100"],
            validate: {
                validator: Number.isInteger,
                message: "Seat count must be a whole number"
            }
        },
        transmission: {
            type: String,
            required: [true, "Transmission type is required"],
            enum: {
                values: ["automatic", "manual"],
                message: "Transmission must be automatic or manual"
            }
        },
        fuelType: {
            type: String,
            required: [true, "Fuel type is required"],
            enum: {
                values: ["petrol", "diesel", "electric", "hybrid"],
                message: "Fuel type must be petrol, diesel, electric or hybrid"
            }
        },
        rentalPrice: {
            type: Number,
            required: [true, "Rental price is required"],
            min: [0, "Rental price cannot be negative"]
        },
        status: {
            type: String,
            required: [true, "Status is required"],
            enum: {
                values: ["available", "rented", "maintenance", "inactive"],
                message: "Status must be available, rented, maintenance or inactive"
            },
            default: "available"
        },
        images: {
            type: [String],
            default: [],
            validate: {
                validator: (values) =>
                    values.every((imageUrl) => /^https?:\/\/[^\s]+$/i.test(imageUrl)),
                message: "Each image must be a valid HTTP or HTTPS URL"
            }
        }
    },
    { timestamps: true }
);

vehicleSchema.index({ registrationNumber: 1 }, { unique: true });
vehicleSchema.index({ category: 1 });
vehicleSchema.index({ status: 1 });

const Vehicle = mongoose.models.Vehicle || mongoose.model("Vehicle", vehicleSchema);

export default Vehicle;
