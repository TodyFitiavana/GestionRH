const Absence = require("../models/Absence");
const Notification = require("../models/Notification");

exports.getAll = async (req, res) => {
  try {
    const { id_agent, cause } = req.query;
    const filter = {};
    if (id_agent) filter.id_agent = id_agent;
    if (cause) filter.cause = cause;

    const docs = await Absence.find(filter)
      .populate("id_agent", "nom prenoms matricule")
      .sort({ date: -1 });
    res.json({ success: true, count: docs.length, data: docs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.create = async (req, res) => {
  try {
    const doc = await Absence.create(req.body);
    // Si non justifiée, marquer l'agent absent
    if (req.body.cause === "Non justifiée") {
      const Agent = require("../models/Agent");
      await Agent.findByIdAndUpdate(req.body.id_agent, { situation: "absent" });
    }
    const populated = await Absence.findById(doc._id).populate(
      "id_agent",
      "nom prenoms matricule",
    );
    res.status(201).json({ success: true, data: populated });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

exports.update = async (req, res) => {
  try {
    const doc = await Absence.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).populate("id_agent", "nom prenoms matricule");
    if (!doc)
      return res.status(404).json({ success: false, message: "Introuvable" });

    // Créer une notification lorsque l'absence est terminée
    if (req.body.statut === "termine") {
      try {
        const finishedDate = doc.date
          ? doc.date.toISOString
            ? doc.date.toISOString()
            : String(doc.date)
          : "";
        await Notification.create({
          type: "absence_termine",
          message: `L'absence de ${doc.id_agent?.nom || ""} ${doc.id_agent?.prenoms || ""} est terminée le ${finishedDate}`,
          agent: doc.id_agent,
        });
      } catch (e) {
        // eslint-disable-next-line no-console
        console.error("Erreur création notification:", e?.message || e);
      }
    }

    res.json({ success: true, data: doc });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

exports.remove = async (req, res) => {
  try {
    const doc = await Absence.findByIdAndDelete(req.params.id);
    if (!doc)
      return res.status(404).json({ success: false, message: "Introuvable" });
    res.json({ success: true, message: "Absence supprimée" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
