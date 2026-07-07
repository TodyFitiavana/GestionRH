const mongoose = require("mongoose");

const avancementSchema = new mongoose.Schema(
  {
    id_agent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Agent",
      required: [true, "L'agent est obligatoire"],
    },
    id_grade: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Grade",
      required: [true, "Le grade est obligatoire"],
    },
    date_avancement: {
      type: Date,
      required: [true, "La date d'avancement est obligatoire"],
    },
    decision: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Avancement", avancementSchema);
