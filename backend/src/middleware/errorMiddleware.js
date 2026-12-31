
const errorMiddleware = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal Server Error";

  if (err.name === "CastError") {
    statusCode = 400;
    message = "Invalid resource ID";
  } else if (err.code === 11000) {
    statusCode = 409;
    const duplicatedField = err.keyValue ? Object.keys(err.keyValue)[0] : null;
    message = duplicatedField
      ? `${duplicatedField} already exists`
      : "Duplicate value detected";
  } else if (err.name === "ValidationError") {
    statusCode = 400;
    message = "Validation failed";
  }

  return res.status(statusCode).json({
    success: false,
    message: statusCode >= 500 ? (err.statusCode ? message : "Internal Server Error") : message,
    data: null,
    ...(err.name === "ValidationError" ? { errors: Object.values(err.errors).map((item) => ({ msg: item.message, path: item.path })) } : {})
  });
};

export default errorMiddleware;
