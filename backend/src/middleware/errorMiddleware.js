
const errorMiddleware = (err, req, res, next) => {
  const statusCode = err.statusCode || (err.code === 11000 ? 409 : 500);
  const message = err.code === 11000 ? "A user with this email already exists" : err.name === "ValidationError" ? "Validation failed" : err.message;

  return res.status(statusCode).json({
    success: false,
    message: statusCode >= 500 ? (err.statusCode ? message : "Internal Server Error") : message,
    data: null,
    ...(err.name === "ValidationError" ? { errors: Object.values(err.errors).map((item) => ({ msg: item.message, path: item.path })) } : {})
  });
};

export default errorMiddleware;
