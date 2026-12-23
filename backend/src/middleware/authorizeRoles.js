export default (...roles) => (req, res, next) => {
  if (!req.user) return res.status(401).json({ success: false, message: "Authentication required", data: null });
  if (!roles.includes(req.user.role)) return res.status(403).json({ success: false, message: "You are not authorised to perform this action", data: null });
  next();
};
