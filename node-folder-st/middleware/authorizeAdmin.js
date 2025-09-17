function authorizeAdmin(req, res, next) {
  try {
    if (req.user.role !== 'admin') {
      return res.json({ message: "Access Denied" });
    }
  } catch (error) {
    console.error("AuthorizeAdmin error:", error);
    return res.json({ message: "Internal server error" });
  }
  next();
}

module.exports = { authorizeAdmin };