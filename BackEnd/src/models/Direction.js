const mongoose = require("mongoose");

const directionSchema = new mongoose.Schema(
  {
    nom_direction: {
      type: String,
      required: [true, "Le nom est obligatoire"],
      trim: true,
    },
    code_direction: {
      type: String,
      required: [true, "Le code est obligatoire"],
      unique: true,
      trim: true,
      uppercase: true,
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Direction", directionSchema);
