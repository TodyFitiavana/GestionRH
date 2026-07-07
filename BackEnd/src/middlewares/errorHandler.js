const errorHandler = (err, req, res, next) => {
  console.error(err.stack);

  // Erreur de validation Mongoose
  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((val) => val.message);
    return res.status(400).json({ success: false, message: messages[0] });
  }

  // Erreur de duplication (ex: email déjà utilisé)
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern)[0];
    return res
      .status(400)
      .json({ success: false, message: `${field} déjà utilisé` });
  }

  // Erreur de token JWT
  if (err.name === "JsonWebTokenError") {
    return res.status(401).json({ success: false, message: "Token invalide" });
  }

  // Erreur de token expiré
  if (err.name === "TokenExpiredError") {
    return res.status(401).json({ success: false, message: "Token expiré" });
  }

  // Erreur par défaut
  res.status(500).json({ success: false, message: "Erreur serveur" });
};

module.exports = errorHandler;
