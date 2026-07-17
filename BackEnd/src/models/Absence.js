const mongoose = require("mongoose");

const absenceSchema = new mongoose.Schema(
  {
    id_agent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Agent",
      required: [true, "L'agent est obligatoire"],
    },
    cause: {
      type: String,
      required: [true, "La cause est obligatoire"],
      enum: ["Non justifiée", "Maladie", "Familiale", "Autre"],
    },
    nombre_jours: {
      type: Number,
      default: 1,
      min: 1,
    },
    date_deb: {
      type: Date,
      required: [true, "La date de début est obligatoire"],
      alias: "date",
    },
    justificatif: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Absence", absenceSchema);
