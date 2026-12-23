import sendResponse from "../utils/apiResponse.js";

/**
 * Temporary auth guard for parallel development before Member 1's JWT middleware is merged.
 * Accepts `req.user` when already populated by upstream auth middleware, or
 * `x-user-id` / `x-user-role` headers in non-production environments.
 */
export const requireAuth = (req, res, next) => {
  if (req.user && req.user.id) {
    return next();
  }

  if (process.env.NODE_ENV !== "production") {
    const headerUserId = req.headers["x-user-id"];
    const headerUserRole = req.headers["x-user-role"] || "customer";

    if (headerUserId) {
      req.user = {
        id: String(headerUserId),
        role: String(headerUserRole).toLowerCase()
      };
      return next();
    }
  }

  return sendResponse(res, 401, "Authentication required");
};

export const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return sendResponse(res, 403, "Forbidden: insufficient permissions");
    }
    return next();
  };
};
