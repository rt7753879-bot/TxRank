// Global error handler — catches all unhandled errors from async routes
export const errorHandler = (err, req, res, next) => {
  console.error(`[ERROR] ${req.method} ${req.path}:`, err.message);

  // Mongoose duplicate key error (race condition fallback)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || "field";
    return res.status(409).json({
      success: false,
      error: `Duplicate value for ${field}. This request was already processed.`,
    });
  }

  // Mongoose validation errors
  if (err.name === "ValidationError") {
    const details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return res.status(400).json({ success: false, error: "Validation failed", details });
  }

  // Mongoose cast errors (invalid ObjectId, etc.)
  if (err.name === "CastError") {
    return res.status(400).json({ success: false, error: `Invalid value for field '${err.path}'.` });
  }

  // Default 500
  res.status(err.status || 500).json({
    success: false,
    error: err.message || "Internal Server Error",
  });
};

// Wrap async route handlers to forward errors to errorHandler
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
