const mongoose = require("mongoose");

const gradeSchema = new mongoose.Schema(
  {
    nom_grade: {
      type: String,
      required: [true, "Le nom du grade est obligatoire"],
      unique: true,
      trim: true,
    },
    ordre: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Grade", gradeSchema);
