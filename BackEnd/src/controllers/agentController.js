const Agent = require("../models/Agent");
const Fonction = require("../models/Fonction");
const Service = require("../models/Service");
const Grade = require("../models/Grade");
const Statut = require("../models/Statut");
const Direction = require("../models/Direction");
const {
  renewAgentLeaveBalanceIfNeeded,
  refreshAgentSituationFromLeaves,
  createCareerNotificationIfNeeded,
} = require("../utils/congeHelper");
const {
  syncRetirementStatus,
  createRetirementNotificationIfNeeded,
  getRetirementYear,
  getRetirementDate,
} = require("../utils/retirementHelper");

const POPULATE = [
  { path: "id_statut", select: "libelle" },
  { path: "id_grade", select: "nom_grade" },
  { path: "id_corps", select: "nom_corps" },
  { path: "id_categorie", select: "libelle niveau" },
  { path: "id_fonction", select: "nom_fonction id_service" },
  { path: "id_echelon", select: "echelon anciennete indice" },
  {
    path: "id_service",
    select: "nom_service id_direction",
    populate: {
      path: "id_direction",
      select: "nom_direction code_direction",
    },
  },
  { path: "id_direction", select: "nom_direction code_direction" },
];

// ── GET tous les agents ───────────────────────────────────────
exports.getAll = async (req, res) => {
  try {
    const {
      search,
      id_statut,
      id_direction,
      situation,
      id_grade,
      id_fonction,
      page = 1,
      limit = 10,
    } = req.query;

    const filter = {};
    if (req.query.archived === "true") {
      filter.archived = true;
    } else {
      filter.archived = { $ne: true };
    }
    if (id_statut) filter.id_statut = id_statut;
    if (situation) filter.situation = situation;
    if (id_direction) filter.id_direction = id_direction;
    if (id_grade) filter.id_grade = id_grade;
    if (id_fonction) filter.id_fonction = id_fonction;

    if (search) {
      filter.$or = [
        { nom: { $regex: search, $options: "i" } },
        { prenoms: { $regex: search, $options: "i" } },
        { matricule: { $regex: search, $options: "i" } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const total = await Agent.countDocuments(filter);
    const agents = await Agent.find(filter)
      .populate(POPULATE)
      .sort({ nom: 1 })
      .skip(skip)
      .limit(Number(limit));

    for (let agent of agents) {
      await renewAgentLeaveBalanceIfNeeded(agent);
      await refreshAgentSituationFromLeaves(agent);
      await syncRetirementStatus(agent);
      await createRetirementNotificationIfNeeded(agent);
      await createCareerNotificationIfNeeded(agent);
    }

    res.json({
      success: true,
      total,
      page: Number(page),
      pages: Math.ceil(total / limit),
      data: agents,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── GET un agent avec toute sa carrière ───────────────────────
exports.getOne = async (req, res) => {
  try {
    const agent = await Agent.findById(req.params.id).populate(POPULATE);
    if (!agent)
      return res
        .status(404)
        .json({ success: false, message: "Agent introuvable" });

    await renewAgentLeaveBalanceIfNeeded(agent);
    await refreshAgentSituationFromLeaves(agent);
    await syncRetirementStatus(agent);
    await createRetirementNotificationIfNeeded(agent);
    await createCareerNotificationIfNeeded(agent);

    // Récupérer avancements, congés, absences, missions, documents
    const Avancement = require("../models/Avancement");
    const Conge = require("../models/Conge");
    const Absence = require("../models/Absence");
    const Mission = require("../models/Mission");
    const Document = require("../models/Document");

    const [avancements, conges, absences, missions, documents] =
      await Promise.all([
        Avancement.find({ id_agent: agent._id })
          .populate("id_grade", "nom_grade")
          .sort({ date_avancement: -1 }),
        Conge.find({ id_agent: agent._id }).sort({ date_deb: -1 }),
        Absence.find({ id_agent: agent._id }).sort({ date: -1 }),
        Mission.find({ agents: agent._id }).sort({ date_deb: -1 }),
        Document.find({ id_agent: agent._id }).sort({ createdAt: -1 }),
      ]);

    res.json({
      success: true,
      data: {
        ...agent.toObject(),
        avancements,
        conges,
        absences,
        missions,
        documents,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Helper to clean empty optional values to avoid Mongoose CastErrors
const cleanPayload = (body) => {
  const payload = { ...body };
  // Optional ObjectId fields - set empty strings to null
  const optionalObjectIds = [
    "id_grade",
    "id_echelon",
    "id_corps",
    "id_categorie",
    "id_service",
    "id_direction",
  ];
  optionalObjectIds.forEach((field) => {
    if (payload[field] === "") {
      payload[field] = null;
    }
  });
  // Optional date fields - set empty strings to null
  const optionalDates = ["date_naissance", "date_nomination", "date_echelon"];
  optionalDates.forEach((field) => {
    if (payload[field] === "") {
      payload[field] = null;
    }
  });
  // Don't allow empty strings for required fields - remove them so Mongoose validation catches it
  const requiredFields = [
    "matricule",
    "nom",
    "prenoms",
    "sexe",
    "date_recrutement",
    // id_statut and id_fonction are conditionally required (see create/update logic)
  ];
  requiredFields.forEach((field) => {
    if (payload[field] === "") {
      delete payload[field];
    }
  });
  return payload;
};

const deriveServiceFromFonction = async (payload) => {
  if (!payload.id_service && payload.id_fonction) {
    const fonction = await Fonction.findById(payload.id_fonction).select(
      "id_service",
    );
    if (fonction?.id_service) {
      payload.id_service = fonction.id_service;
    }
  }

  if (!payload.id_direction && payload.id_service) {
    const service = await Service.findById(payload.id_service).select(
      "id_direction",
    );
    if (service?.id_direction) {
      payload.id_direction = service.id_direction;
    }
  }

  return payload;
};

const getReferenceLabel = async (Model, id, labelField) => {
  if (!id) return null;
  const doc = await Model.findById(id).select(labelField).lean();
  return doc ? doc[labelField] : null;
};

const getReferenceLabels = async (payload) => {
  const labels = {};
  if (payload.id_grade) {
    labels.id_grade = await getReferenceLabel(
      Grade,
      payload.id_grade,
      "nom_grade",
    );
  }
  if (payload.id_statut) {
    labels.id_statut = await getReferenceLabel(
      Statut,
      payload.id_statut,
      "libelle",
    );
  }
  if (payload.id_service) {
    labels.id_service = await getReferenceLabel(
      Service,
      payload.id_service,
      "nom_service",
    );
  }
  if (payload.id_direction) {
    labels.id_direction = await getReferenceLabel(
      Direction,
      payload.id_direction,
      "nom_direction",
    );
  }
  return labels;
};

const buildHistoryEntry = async (
  agent,
  payload,
  previousAgent,
  payloadLabels = {},
) => {
  const changes = [];
  const addChange = (type, title, description, details = {}) => {
    changes.push({
      type,
      date: new Date(),
      title,
      description,
      details,
    });
  };

  const getLabelValue = (field, value, labelMap) => {
    if (labelMap && labelMap[field]) return labelMap[field];
    return value?.toString ? value.toString() : value;
  };

  if (previousAgent?.id_grade?.toString() !== payload.id_grade?.toString()) {
    addChange(
      "grade",
      `Grade mis à jour${payload.id_grade ? "" : " (supprimé)"}`,
      payload.id_grade
        ? `Changement de grade enregistré`
        : "Le grade a été retiré",
      {
        champ: "id_grade",
        ancien: getLabelValue("id_grade", previousAgent?.id_grade, {
          id_grade: previousAgent?.id_grade?.nom_grade,
        }),
        nouveau: getLabelValue("id_grade", payload.id_grade, payloadLabels),
      },
    );
  }

  if (previousAgent?.id_statut?.toString() !== payload.id_statut?.toString()) {
    addChange(
      "statut",
      "Statut modifié",
      "Le statut de l’agent a été mis à jour",
      {
        champ: "id_statut",
        ancien: getLabelValue("id_statut", previousAgent?.id_statut, {
          id_statut: previousAgent?.id_statut?.libelle,
        }),
        nouveau: getLabelValue("id_statut", payload.id_statut, payloadLabels),
      },
    );
  }

  if (
    previousAgent?.id_service?.toString() !== payload.id_service?.toString()
  ) {
    addChange(
      "affectation",
      "Affectation modifiée",
      "Le service de l’agent a été mis à jour",
      {
        champ: "id_service",
        ancien: getLabelValue("id_service", previousAgent?.id_service, {
          id_service: previousAgent?.id_service?.nom_service,
        }),
        nouveau: getLabelValue("id_service", payload.id_service, payloadLabels),
      },
    );
  }

  if (
    previousAgent?.id_direction?.toString() !== payload.id_direction?.toString()
  ) {
    addChange(
      "affectation",
      "Direction modifiée",
      "La direction de l’agent a été mise à jour",
      {
        champ: "id_direction",
        ancien: getLabelValue("id_direction", previousAgent?.id_direction, {
          id_direction: previousAgent?.id_direction?.nom_direction,
        }),
        nouveau: getLabelValue(
          "id_direction",
          payload.id_direction,
          payloadLabels,
        ),
      },
    );
  }

  if (previousAgent?.situation !== payload.situation) {
    addChange(
      "statut",
      "Situation mise à jour",
      "La situation de l’agent a changé",
      {
        ancien: previousAgent?.situation || null,
        nouveau: payload.situation || null,
      },
    );
  }

  const simpleFields = [
    ["nom", "Nom modifié"],
    ["prenoms", "Prénom(s) modifié(s)"],
    ["cin", "CIN modifié"],
    ["adresse", "Adresse modifiée"],
    ["tel", "Téléphone modifié"],
    ["date_naissance", "Date de naissance modifiée"],
    ["date_nomination", "Date de nomination modifiée"],
    ["date_echelon", "Date d'échelon modifiée"],
    ["date_recrutement", "Date de recrutement modifiée"],
  ];

  simpleFields.forEach(([field, title]) => {
    const prev = previousAgent?.[field];
    const next = payload[field];
    if (prev !== next && (prev !== undefined || next !== undefined)) {
      addChange(
        "modification",
        title,
        "Une information personnelle a été mise à jour",
        { champ: field, ancien: prev || null, nouveau: next || null },
      );
    }
  });

  if (changes.length === 0) {
    return null;
  }

  const existing = Array.isArray(agent.historique_parcours)
    ? agent.historique_parcours
    : [];

  return [...existing, ...changes];
};

// ── CREATE ────────────────────────────────────────────────────
exports.create = async (req, res) => {
  try {
    const cleaned = cleanPayload(req.body);
    let payload = await deriveServiceFromFonction(cleaned);

    // If grade is STO (stagiaire), make some fields optional
    if (payload.id_grade) {
      try {
        const gradeDoc = await Grade.findById(payload.id_grade).select(
          "nom_grade",
        );
        const isStagiaire =
          gradeDoc && String(gradeDoc.nom_grade).toUpperCase() === "STO";
        if (isStagiaire) {
          // allow these fields to be null/absent
          payload.id_statut = payload.id_statut || null;
          payload.id_echelon = payload.id_echelon || null;
          payload.id_fonction = payload.id_fonction || null;
          payload.id_corps = payload.id_corps || null;
          payload.id_categorie = payload.id_categorie || null;
        }
      } catch (e) {
        // ignore grade lookup errors and proceed with normal flow
      }
    }

    const agent = await Agent.create(payload);
    const populated = await Agent.findById(agent._id).populate(POPULATE);
    if (populated) {
      await syncRetirementStatus(populated);
      await createRetirementNotificationIfNeeded(populated);
    }
    res.status(201).json({ success: true, data: populated });
  } catch (err) {
    if (err.code === 11000) {
      return res
        .status(409)
        .json({ success: false, message: "Matricule déjà existant" });
    }
    res.status(400).json({ success: false, message: err.message });
  }
};

exports.removeHistoryEntry = async (req, res) => {
  try {
    const agent = await Agent.findById(req.params.id);
    if (!agent) {
      return res
        .status(404)
        .json({ success: false, message: "Agent introuvable" });
    }

    const historyId = req.params.historyId;
    const initialLength = (agent.historique_parcours || []).length;
    agent.historique_parcours = (agent.historique_parcours || []).filter(
      (entry) => String(entry._id || entry.id) !== String(historyId),
    );

    if (agent.historique_parcours.length === initialLength) {
      return res
        .status(404)
        .json({ success: false, message: "Entrée d’historique introuvable" });
    }

    await agent.save();
    const updatedAgent = await Agent.findById(agent._id).populate(POPULATE);
    res.json({ success: true, data: updatedAgent });
  } catch (err) {
    console.error("❌ REMOVE HISTORY ENTRY ERROR:", err.message);
    res.status(400).json({ success: false, message: err.message });
  }
};

// ── UPDATE ────────────────────────────────────────────────────
exports.update = async (req, res) => {
  try {
    const cleaned = cleanPayload(req.body);
    const payload = await deriveServiceFromFonction(cleaned);
    const previousAgent = await Agent.findById(req.params.id).populate(
      POPULATE,
    );

    if (!previousAgent) {
      return res
        .status(404)
        .json({ success: false, message: "Agent introuvable" });
    }

    // If grade becomes STO, ensure certain fields can be null
    if (payload.id_grade) {
      try {
        const gradeDoc = await Grade.findById(payload.id_grade).select(
          "nom_grade",
        );
        const isStagiaire =
          gradeDoc && String(gradeDoc.nom_grade).toUpperCase() === "STO";
        if (isStagiaire) {
          payload.id_statut = payload.id_statut || null;
          payload.id_echelon = payload.id_echelon || null;
          payload.id_fonction = payload.id_fonction || null;
          payload.id_corps = payload.id_corps || null;
          payload.id_categorie = payload.id_categorie || null;
        }
      } catch (e) {
        // ignore
      }
    }

    const payloadLabels = await getReferenceLabels(payload);
    const historyEntries = await buildHistoryEntry(
      previousAgent,
      payload,
      previousAgent,
      payloadLabels,
    );
    const updatePayload = historyEntries
      ? { ...payload, historique_parcours: historyEntries }
      : payload;

    let agent;
    // If updating nested yearly balances, assign and save the document to ensure arrays/subdocs persist correctly
    if (
      Object.prototype.hasOwnProperty.call(
        updatePayload,
        "solde_conge_par_annee",
      )
    ) {
      Object.assign(previousAgent, updatePayload);
      await previousAgent.save();
      agent = await Agent.findById(previousAgent._id).populate(POPULATE);
    } else {
      agent = await Agent.findByIdAndUpdate(req.params.id, updatePayload, {
        new: true,
        runValidators: true,
      }).populate(POPULATE);
    }

    if (!agent)
      return res
        .status(404)
        .json({ success: false, message: "Agent introuvable" });
    await syncRetirementStatus(agent);
    await createRetirementNotificationIfNeeded(agent);
    res.json({ success: true, data: agent });
  } catch (err) {
    console.error("❌ UPDATE AGENT ERROR:", err.message);
    // Extract field name from validation error if possible
    const fieldMatch = err.message.match(/path `(\w+)`/);
    const fieldName = fieldMatch ? fieldMatch[1] : "unknown";
    const message = err.message.includes("Path")
      ? `Le champ "${fieldName}" est invalide ou requis`
      : err.message;
    res.status(400).json({ success: false, message });
  }
};

// ── DELETE ────────────────────────────────────────────────────
exports.remove = async (req, res) => {
  try {
    const agent = await Agent.findByIdAndUpdate(
      req.params.id,
      { archived: true, archivedAt: new Date() },
      { new: true },
    );
    if (!agent)
      return res
        .status(404)
        .json({ success: false, message: "Agent introuvable" });

    try {
      const Notification = require("../models/Notification");
      await Notification.create({
        type: "agent_archived",
        message: `L'agent ${agent.nom} ${agent.prenoms} (${agent.matricule}) a été archivé.`,
        agent: agent._id,
      });
    } catch (e) {
      console.error(
        "Erreur création notification archivage agent:",
        e?.message || e,
      );
    }

    res.json({ success: true, message: "Agent archivé" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.restore = async (req, res) => {
  try {
    const agent = await Agent.findByIdAndUpdate(
      req.params.id,
      { archived: false, archivedAt: null },
      { new: true },
    ).populate(POPULATE);
    if (!agent)
      return res
        .status(404)
        .json({ success: false, message: "Agent introuvable" });

    try {
      const Notification = require("../models/Notification");
      await Notification.create({
        type: "agent_restored",
        message: `L'agent ${agent.nom} ${agent.prenoms} (${agent.matricule}) a été restauré.`,
        agent: agent._id,
      });
    } catch (e) {
      console.error(
        "Erreur création notification restauration agent:",
        e?.message || e,
      );
    }

    res.json({ success: true, data: agent });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.permanentRemove = async (req, res) => {
  try {
    const agent = await Agent.findByIdAndDelete(req.params.id);
    if (!agent)
      return res
        .status(404)
        .json({ success: false, message: "Agent introuvable" });
    res.json({ success: true, message: "Agent supprimé définitivement" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getRetirementPlanning = async (req, res) => {
  try {
    const selectedYear = Number(req.query.year || new Date().getFullYear());
    const agents = await Agent.find({
      date_naissance: { $exists: true, $ne: null },
      archived: { $ne: true },
    })
      .populate(POPULATE)
      .sort({ nom: 1 });

    const plannedRetirements = agents
      .map((agent) => ({
        ...agent.toObject(),
        retirementYear: getRetirementYear(agent.date_naissance),
      }))
      .filter((agent) => agent.retirementYear === selectedYear);

    res.json({
      success: true,
      year: selectedYear,
      count: plannedRetirements.length,
      data: plannedRetirements,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── Confirm retirement ────────────────────────────────────────
exports.confirmRetirement = async (req, res) => {
  try {
    const agent = await Agent.findById(req.params.id);
    if (!agent)
      return res
        .status(404)
        .json({ success: false, message: "Agent introuvable" });

    if (!agent.date_naissance) {
      return res
        .status(400)
        .json({ success: false, message: "Date de naissance manquante" });
    }

    const retirementDate = getRetirementDate(agent.date_naissance);
    agent.est_retire = true;
    agent.situation = "retraite";
    if (retirementDate && !agent.date_retraite) {
      agent.date_retraite = retirementDate;
    }
    await agent.save();

    // Créer une notification de retraite confirmée
    try {
      const Notification = require("../models/Notification");
      await Notification.create({
        type: "retirement_confirmed",
        message: `La retraite de ${agent.nom} ${agent.prenoms} (${agent.matricule}) a été confirmée le ${new Date().toLocaleDateString("fr-FR")}`,
        agent: agent._id,
      });
    } catch (e) {
      // eslint-disable-next-line no-console
      console.error("Erreur création notification retraite:", e?.message || e);
    }

    const populated = await Agent.findById(agent._id).populate(POPULATE);
    res.json({ success: true, data: populated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── STATS dashboard ───────────────────────────────────────────
exports.getStats = async (req, res) => {
  try {
    const [
      total,
      actifs,
      enConge,
      enMission,
      absents,
      parSexe,
      parStatut,
      parDirection,
      parAffectation,
    ] = await Promise.all([
      Agent.countDocuments({ archived: { $ne: true } }),
      Agent.countDocuments({ archived: { $ne: true }, situation: "actif" }),
      Agent.countDocuments({ archived: { $ne: true }, situation: "conge" }),
      Agent.countDocuments({ archived: { $ne: true }, situation: "mission" }),
      Agent.countDocuments({ archived: { $ne: true }, situation: "absent" }),
      Agent.aggregate([{ $group: { _id: "$sexe", total: { $sum: 1 } } }]),
      Agent.aggregate([
        { $group: { _id: "$id_statut", total: { $sum: 1 } } },
        {
          $lookup: {
            from: "statuts",
            localField: "_id",
            foreignField: "_id",
            as: "statut",
          },
        },
        { $unwind: "$statut" },
        { $project: { statut: "$statut.libelle", total: 1, _id: 0 } },
      ]),
      Agent.aggregate([
        { $group: { _id: "$id_direction", total: { $sum: 1 } } },
        {
          $lookup: {
            from: "directions",
            localField: "_id",
            foreignField: "_id",
            as: "direction",
          },
        },
        { $unwind: "$direction" },
        {
          $project: {
            direction: "$direction.code_direction",
            total: 1,
            _id: 0,
          },
        },
      ]),
      // group by affectation (regional / centrale)
      Agent.aggregate([
        { $group: { _id: "$affectation", total: { $sum: 1 } } },
      ]),
    ]);

    res.json({
      success: true,
      data: {
        totalAgents: total,
        actifs,
        enConge,
        enMission,
        absents,
        parSexe,
        parStatut,
        parDirection,
        parAffectation,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
