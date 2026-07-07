const mongoose = require("mongoose");

const fonctionSchema = new mongoose.Schema(
  {
    nom_fonction: {
      type: String,
      required: [true, "Le nom de la fonction est obligatoire"],
      trim: true,
    },
    id_service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      required: [true, "Le service est obligatoire"],
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Fonction", fonctionSchema);
