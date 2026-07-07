const mongoose = require('mongoose')

const statutSchema = new mongoose.Schema(
  {
    libelle: {
      type:     String,
      required: [true, 'Le libellé est obligatoire'],
      unique:   true,
      trim:     true,
      uppercase: true,
    },
  },
  { timestamps: true }
)

module.exports = mongoose.model('Statut', statutSchema)