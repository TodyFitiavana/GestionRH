const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    type: { type: String, required: true },
    message: { type: String, required: true },
    conge: { type: mongoose.Schema.Types.ObjectId, ref: "Conge" },
    agent: { type: mongoose.Schema.Types.ObjectId, ref: "Agent" },
    read: { type: Boolean, default: false },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Notification", notificationSchema);
