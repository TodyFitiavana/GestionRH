const mongoose = require("mongoose");

const serviceSchema = new mongoose.Schema(
  {
    nom_service: {
      type: String,
      required: [true, "Le nom du service est obligatoire"],
      trim: true,
    },
    id_direction: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Direction",
      required: [true, "La direction est obligatoire"],
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Service", serviceSchema);
