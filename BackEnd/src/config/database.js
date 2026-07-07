const mongoose = require("mongoose");

const path = require("path");

require("dotenv").config({
  path: path.resolve(__dirname, "../../.env"),
});

console.log("🔍 MONGODB_URI depuis database.js:", process.env.MONGODB_URI);

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI);

    console.log(`✅ MongoDB Connecté : ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ Erreur : ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
