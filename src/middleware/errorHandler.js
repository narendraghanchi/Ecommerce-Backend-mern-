const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;

  console.error("❌ Error:", err);

  // Mongoose - Invalid ID
  if (err.name === "CastError") {
    error.message = `Resource nahi mila: ${err.value}`;
    return res.status(404).json({ success: false, message: error.message });
  }

  // Mongoose - Duplicate key
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    error.message = `${field} already exist karta hai`;
    return res.status(400).json({ success: false, message: error.message });
  }

  // Mongoose - Validation error
  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ success: false, message: messages });
  }

  // JWT errors
  if (err.name === "JsonWebTokenError") {
    return res.status(401).json({ success: false, message: "Token invalid hai" });
  }
  if (err.name === "TokenExpiredError") {
    return res.status(401).json({ success: false, message: "Token expire ho gaya" });
  }

  res.status(err.statusCode || 500).json({
    success: false,
    message: error.message || "Server mein kuch gadbad hui",
  });
};

module.exports = errorHandler;
