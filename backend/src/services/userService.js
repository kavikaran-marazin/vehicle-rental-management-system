import User from "../models/User.js";

export const publicUser = (user) => ({
  id: user._id.toString(), name: user.name, email: user.email,
  role: user.role, ...(user.customerType ? { customerType: user.customerType } : {}),
  ...(user.phone ? { phone: user.phone } : {}), createdAt: user.createdAt, updatedAt: user.updatedAt,
});

export async function listUsers() {
  const users = await User.find().sort({ createdAt: -1 });
  return users.map(publicUser);
}

export async function getUser(id) {
  const user = await User.findById(id);
  return user ? publicUser(user) : null;
}

export async function updateUser(id, updates) {
  const allowed = {};
  for (const key of ["name", "email", "phone", "customerType"]) {
    if (updates[key] !== undefined) allowed[key] = updates[key];
  }
  const user = await User.findByIdAndUpdate(id, allowed, { returnDocument: "after", runValidators: true });
  return user ? publicUser(user) : null;
}

export async function deleteUser(id) {
  return User.findByIdAndDelete(id);
}
