const mongoose = require("mongoose");

const categorieSchema = new mongoose.Schema(
  {
    libelle: {
      type: String,
      required: [true, "Le libellé est obligatoire"],
      unique: true,
      trim: true,
      uppercase: true,
    },
    niveau: {
      type: Number,
      required: [true, "Le niveau est obligatoire"],
      min: 1,
      max: 8,
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Categorie", categorieSchema);
