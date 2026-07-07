const mongoose = require("mongoose");

const echelonSchema = new mongoose.Schema(
  {
    id_grade: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Grade",
      required: [true, "Le grade est obligatoire"],
    },
    echelon: {
      type: Number,
      min: 1,
    },
    anciennete: {
      type: Number,
      default: 0,
      min: 0,
    },
    indice: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true },
);

// Un grade ne peut pas avoir deux fois le même échelon
// Mais plusieurs échelons vides peuvent exister pour un même grade.
echelonSchema.index(
  { id_grade: 1, echelon: 1 },
  {
    unique: true,
    partialFilterExpression: { echelon: { $exists: true } },
  },
);

module.exports = mongoose.model("Echelon", echelonSchema);
