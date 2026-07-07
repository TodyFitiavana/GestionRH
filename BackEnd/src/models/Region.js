const mongoose = require("mongoose");

const regionSchema = new mongoose.Schema(
  {
    nom_region: {
      type: String,
      required: [true, "Le nom est obligatoire"],
      trim: true,
    },
    code_region: {
      type: String,
      required: [true, "Le code est obligatoire"],
      unique: true,
      trim: true,
      uppercase: true,
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Region", regionSchema);
