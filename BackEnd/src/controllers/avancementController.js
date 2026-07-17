const Avancement = require("../models/Avancement");
const Agent = require("../models/Agent");

exports.getAll = async (req, res) => {
  try {
    const { id_agent } = req.query;
    const filter = id_agent ? { id_agent } : {};
    const docs = await Avancement.find(filter)
      .populate({
        path: "id_agent",
        select: "nom prenoms matricule archived",
        match: { archived: { $ne: true } },
      })
      .populate("id_grade", "nom_grade")
      .sort({ date_avancement: -1 });

    const filteredDocs = docs.filter((doc) => doc.id_agent);
    res.json({ success: true, count: filteredDocs.length, data: filteredDocs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.create = async (req, res) => {
  try {
    const doc = await Avancement.create(req.body);
    const populated = await Avancement.findById(doc._id)
      .populate("id_agent", "nom prenoms matricule")
      .populate("id_grade", "nom_grade");
    res.status(201).json({ success: true, data: populated });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

exports.update = async (req, res) => {
  try {
    const doc = await Avancement.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    })
      .populate("id_agent", "nom prenoms matricule")
      .populate("id_grade", "nom_grade");
    if (!doc)
      return res.status(404).json({ success: false, message: "Introuvable" });
    res.json({ success: true, data: doc });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

exports.remove = async (req, res) => {
  try {
    const doc = await Avancement.findByIdAndDelete(req.params.id);
    if (!doc)
      return res.status(404).json({ success: false, message: "Introuvable" });
    res.json({ success: true, message: "Avancement supprimé" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
