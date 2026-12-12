export function notFound(req, res, _next) {
  res.status(404).json({ message: `Route not found: ${req.originalUrl}` });
}

export function errorHandler(err, _req, res, _next) {
  if (err.code === 11000) return res.status(409).json({ message: "An account with this email already exists" });
  if (err.name === "ValidationError") {
    const message = Object.values(err.errors).map(item => item.message).join(". ");
    return res.status(400).json({ message });
  }
  if (err.name === "CastError") return res.status(400).json({ message: "Invalid value supplied" });
  if (err.type === "entity.too.large") return res.status(413).json({ message: "Request body is too large" });
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({ message: "Request body must contain valid JSON" });
  }
  console.error(err);
  return res.status(err.statusCode || 500).json({ message: err.statusCode ? err.message : "An unexpected server error occurred" });
}
