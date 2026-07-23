const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const path = require("path");

const connectDB = require("./config/database");
const errorHandler = require("./middlewares/errorHandler");
const corsOptions = require("./config/cors");
const initializeDatabase = require("./utils/initializer");

require("dotenv").config({ path: "../.env" });

const app = express();

// Middlewares
app.use(cors(corsOptions));
app.use(express.json());
app.use(morgan("dev"));

app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Routes
app.use("/api", require("./routes"));

// Middleware erreurs
app.use(errorHandler);

// Démarrage serveur
const PORT = process.env.PORT || 3000;

const startServer = async () => {
  try {
    // Connexion MongoDB
    await connectDB();

    // Initialisation automatique
    await initializeDatabase();

    app.listen(PORT, () => {
      console.log(`🌍 Serveur démarré sur http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("❌ Impossible de démarrer le serveur :", error.message);

    process.exit(1);
  }
};

startServer();
