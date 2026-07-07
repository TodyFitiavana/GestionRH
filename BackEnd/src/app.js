const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const path = require("path");
const connectDB = require("./config/database");
const errorHandler = require("./middlewares/errorHandler");
const corsOptions = require("./config/cors");
require("dotenv").config({ path: "../.env" });

const app = express();

// Connexion à MongoDB
connectDB();

// Middlewares
app.use(cors(corsOptions)); // CORS pour React
app.use(express.json()); // Parser le JSON
app.use(morgan("dev")); // Logger les requêtes
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Routes
app.use("/api", require("./routes"));

// Middleware de gestion des erreurs
app.use(errorHandler);

// Démarrer le serveur
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🌍 Serveur démarré sur http://localhost:${PORT}`);
});
