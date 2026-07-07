const Notification = require("../models/Notification");

exports.getAll = async (req, res) => {
  try {
    const docs = await Notification.find()
      .sort({ createdAt: -1 })
      .populate("agent", "nom prenoms matricule");
    res.json({ success: true, count: docs.length, data: docs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.remove = async (req, res) => {
  try {
    const doc = await Notification.findByIdAndDelete(req.params.id);
    if (!doc)
      return res.status(404).json({ success: false, message: "Introuvable" });
    res.json({ success: true, message: "Notification supprimée" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.removeAll = async (req, res) => {
  try {
    await Notification.deleteMany({});
    res.json({
      success: true,
      message: "Toutes les notifications ont été supprimées",
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
