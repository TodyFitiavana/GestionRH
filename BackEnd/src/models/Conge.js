const mongoose = require("mongoose");

const congeSchema = new mongoose.Schema(
  {
    id_agent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Agent",
      required: [true, "L'agent est obligatoire"],
    },
    type_conge: {
      type: String,
      required: [true, "Le type de congé est obligatoire"],
      enum: [
        "Annuel",
        "Maladie",
        "Maternité",
        "Paternité",
        "Exceptionnel",
        "Sans solde",
      ],
    },
    date_deb: {
      type: Date,
      required: [true, "La date de début est obligatoire"],
    },
    date_fin: {
      type: Date,
      required: [true, "La date de fin est obligatoire"],
    },
    annee_conge: {
      type: Number,
    },
    motif: {
      type: String,
      trim: true,
    },
    statut: {
      type: String,
      enum: ["en_attente", "en_cours", "termine", "refuse"],
      default: "en_attente",
    },
    solde_avant: {
      type: Number,
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Conge", congeSchema);
