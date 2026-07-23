const mongoose = require("mongoose");

const documentSchema = new mongoose.Schema(
  {
    nom: {
      type: String,
      required: [true, "Le nom du document est obligatoire"],
      trim: true,
    },
    type: {
      type: String,
      required: [true, "Le type de document est obligatoire"],
      trim: true,
    },
    date: {
      type: Date,
      default: Date.now,
    },
    taille: {
      type: String,
      trim: true,
    },
    chemin: {
      type: String,
      required: [true, "Le chemin du fichier est obligatoire"],
    },
    commentaire: {
      type: String,
      trim: true,
      default: "",
    },
    id_agent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Agent",
      required: [true, "L'agent est obligatoire"],
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Document", documentSchema);
