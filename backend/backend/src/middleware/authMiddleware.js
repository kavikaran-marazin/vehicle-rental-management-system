import jwt from "jsonwebtoken";

export const authenticate = (req, res, next) => {
    const authorization = req.headers.authorization;

    if (!authorization?.startsWith("Bearer ")) {
        return res.status(401).json({
            success: false,
            message: "Authentication required"
        });
    }

    const token = authorization.split(" ")[1];

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded;
        next();
    } catch {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired token"
        });
    }
};

export const authorizeRoles = (...allowedRoles) => (req, res, next) => {
    if (!req.user?.role || !allowedRoles.includes(req.user.role)) {
        return res.status(403).json({
            success: false,
            message: "You are not authorized to perform this action"
        });
    }

    next();
};
