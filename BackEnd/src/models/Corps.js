const mongoose = require("mongoose");

const corpsSchema = new mongoose.Schema(
  {
    nom_corps: {
      type: String,
      required: [true, "Le nom du corps est obligatoire"],
      trim: true,
    },
    id_categorie: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Categorie",
      required: [true, "La catégorie est obligatoire"],
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Corps", corpsSchema);
