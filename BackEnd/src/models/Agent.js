const mongoose = require("mongoose");

const agentSchema = new mongoose.Schema(
  {
    matricule: {
      type: String,
      required: [true, "Le matricule est obligatoire"],
      unique: true,
      trim: true,
      uppercase: true,
    },
    nom: {
      type: String,
      required: [true, "Le nom est obligatoire"],
      trim: true,
    },
    prenoms: {
      type: String,
      required: [true, "Le prénom est obligatoire"],
      trim: true,
    },
    sexe: {
      type: String,
      enum: ["M", "F"],
      required: [true, "Le sexe est obligatoire"],
    },
    date_naissance: {
      type: Date,
    },
    cin: {
      type: String,
      trim: true,
    },
    adresse: {
      type: String,
      trim: true,
    },
    tel: {
      type: String,
      trim: true,
    },
    date_recrutement: {
      type: Date,
      required: [true, "La date de recrutement est obligatoire"],
    },
    date_nomination: {
      type: Date,
    },
    id_statut: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Statut",
      required: [true, "Le statut est obligatoire"],
    },
    id_grade: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Grade",
    },
    id_echelon: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Echelon",
    },
    id_corps: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Corps",
    },
    id_categorie: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Categorie",
    },
    id_fonction: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Fonction",
      required: [true, "La fonction est obligatoire"],
    },
    id_service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
    },
    id_direction: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Direction",
    },
    affectation: {
      type: String,
      enum: ["regional", "centrale"],
      default: "regional",
    },
    situation: {
      type: String,
      enum: ["actif", "conge", "mission", "absent", "retraite"],
      default: "actif",
    },
    est_retire: {
      type: Boolean,
      default: false,
    },
    date_retraite: {
      type: Date,
    },
    solde_conge: {
      type: Number,
      default: 30,
    },
    conge_pris: {
      type: Number,
      default: 0,
    },
    dernier_renouvellement_conge: {
      type: Number,
      default: () => new Date().getFullYear(),
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Agent", agentSchema);
