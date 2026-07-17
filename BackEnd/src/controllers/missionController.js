const Mission = require("../models/Mission");
const Notification = require("../models/Notification");
const Agent = require("../models/Agent");
const { refreshAgentSituationFromLeaves } = require("../utils/congeHelper");

exports.getAll = async (req, res) => {
  try {
    const { statut, type } = req.query;
    const filter = {};
    if (statut) filter.statut = statut;
    if (type) filter.type = type;

    const docs = await Mission.find(filter)
      .populate({
        path: "agents",
        select: "nom prenoms matricule archived",
        match: { archived: { $ne: true } },
      })
      .sort({ date_deb: -1 });

    const filteredDocs = docs.filter(
      (doc) => doc.agents && doc.agents.length > 0,
    );
    res.json({ success: true, count: filteredDocs.length, data: filteredDocs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.create = async (req, res) => {
  try {
    const doc = await Mission.create(req.body);

    if (req.body.agents?.length) {
      const agents = await Agent.find({ _id: { $in: req.body.agents } });
      for (const agent of agents) {
        await refreshAgentSituationFromLeaves(agent);
      }
    }

    const populated = await Mission.findById(doc._id).populate(
      "agents",
      "nom prenoms matricule",
    );
    res.status(201).json({ success: true, data: populated });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

exports.update = async (req, res) => {
  try {
    const doc = await Mission.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).populate("agents", "nom prenoms matricule");
    if (!doc)
      return res.status(404).json({ success: false, message: "Introuvable" });

    if (doc.agents && doc.agents.length > 0) {
      const agents = await Agent.find({ _id: { $in: doc.agents } });
      for (const agent of agents) {
        await refreshAgentSituationFromLeaves(agent);
      }
    }

    // Si mission terminée, remettre les agents actifs
    if (req.body.statut === "termine") {
      await Agent.updateMany(
        { _id: { $in: doc.agents } },
        { situation: "actif" },
      );

      // Créer une notification pour chaque agent
      try {
        if (doc.agents && doc.agents.length > 0) {
          const finishedDate = doc.date_fin
            ? doc.date_fin.toISOString
              ? doc.date_fin.toISOString()
              : String(doc.date_fin)
            : "";
          for (const agent of doc.agents) {
            await Notification.create({
              type: "mission_termine",
              message: `La mission de ${agent.nom} ${agent.prenoms} est terminée le ${finishedDate}`,
              agent: agent._id,
            });
          }
        }
      } catch (e) {
        // eslint-disable-next-line no-console
        console.error("Erreur création notification mission:", e?.message || e);
      }
    }
    res.json({ success: true, data: doc });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

exports.remove = async (req, res) => {
  try {
    const doc = await Mission.findByIdAndDelete(req.params.id);
    if (!doc)
      return res.status(404).json({ success: false, message: "Introuvable" });

    if (doc.agents && doc.agents.length > 0) {
      const agents = await Agent.find({ _id: { $in: doc.agents } });
      for (const agent of agents) {
        await refreshAgentSituationFromLeaves(agent);
      }
    }

    res.json({ success: true, message: "Mission supprimée" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
