const mongoose = require("mongoose");

const missionSchema = new mongoose.Schema(
  {
    localisation: {
      type: String,
      required: [true, "La destination est obligatoire"],
      trim: true,
    },
    objet: {
      type: String,
      required: [true, "L'objet est obligatoire"],
      trim: true,
    },
    date_deb: {
      type: Date,
      required: [true, "La date de départ est obligatoire"],
    },
    date_fin: {
      type: Date,
      required: [true, "La date de retour est obligatoire"],
    },
    type: {
      type: String,
      enum: ["Nationale", "Internationale"],
      default: "Nationale",
    },
    statut: {
      type: String,
      enum: ["planifiee", "en_cours", "termine"],
      default: "planifiee",
    },
    agents: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Agent",
      },
    ],
  },
  { timestamps: true },
);

module.exports = mongoose.model("Mission", missionSchema);
