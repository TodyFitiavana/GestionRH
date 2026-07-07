const jwt = require("jsonwebtoken");
const User = require("../models/User");

// Middleware pour protéger les routes
exports.protect = async (req, res, next) => {
  let token;

  // Vérifier si le token est dans le header Authorization
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    token = req.headers.authorization.split(" ")[1];
  }

  // Si pas de token, retourner une erreur
  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Non autorisé, token manquant",
    });
  }

  try {
    // Vérifier le token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Trouver l'utilisateur associé au token
    req.user = await User.findById(decoded.id);
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Utilisateur non trouvé",
      });
    }

    // Passer au middleware suivant
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Non autorisé, token invalide",
    });
  }
};

// Middleware pour restreindre l'accès à certains rôles
exports.restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Accès refusé",
      });
    }
    next();
  };
};
