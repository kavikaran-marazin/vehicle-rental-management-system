import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ["admin", "staff", "customer"], default: "customer", required: true },
  customerType: { type: String, enum: ["tourist", "business"], required: function () { return this.role === "customer"; } },
  phone: { type: String, trim: true },
}, { timestamps: true });

userSchema.set("toJSON", {
  transform: (_doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    delete ret.passwordHash;
    return ret;
  },
});

export default mongoose.model("User", userSchema);
