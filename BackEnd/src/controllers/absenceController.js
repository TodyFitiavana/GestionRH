const Absence = require("../models/Absence");
const Notification = require("../models/Notification");
const Agent = require("../models/Agent");
const { refreshAgentSituationFromLeaves } = require("../utils/congeHelper");

const ANNUAL_ABSENCE_LIMIT = 20;

const getAbsenceDaysInYear = (absence, year) => {
  if (!absence?.date_deb) return 0;
  const start = new Date(absence.date_deb);
  if (Number.isNaN(start.getTime())) return 0;
  const days = Number(absence.nombre_jours || 1);
  if (days <= 0) return 0;
  const end = new Date(start);
  end.setDate(end.getDate() + days - 1);

  const yearStart = new Date(year, 0, 1);
  const yearEnd = new Date(year, 11, 31, 23, 59, 59, 999);
  const overlapStart = start > yearStart ? start : yearStart;
  const overlapEnd = end < yearEnd ? end : yearEnd;

  if (overlapStart > overlapEnd) return 0;
  return Math.round((overlapEnd - overlapStart) / (1000 * 60 * 60 * 24)) + 1;
};

const getTotalAbsenceDaysForYear = async (agentId, year, excludeId = null) => {
  const yearEnd = new Date(year, 11, 31, 23, 59, 59, 999);
  const filter = {
    id_agent: agentId,
    date_deb: { $lte: yearEnd },
  };
  if (excludeId) {
    filter._id = { $ne: excludeId };
  }

  const absences = await Absence.find(filter)
    .select("nombre_jours date_deb")
    .lean();

  return absences.reduce(
    (sum, absence) => sum + getAbsenceDaysInYear(absence, year),
    0,
  );
};

const validateAbsenceQuota = async (
  agentId,
  dateDeb,
  nombreJours,
  excludeId = null,
) => {
  const parsedDate = new Date(dateDeb);
  if (Number.isNaN(parsedDate.getTime())) {
    return {
      valid: false,
      message: "Date de début invalide.",
    };
  }

  const year = parsedDate.getFullYear();
  const requestedDays = Number(nombreJours || 1);
  if (requestedDays <= 0) {
    return {
      valid: false,
      message: "Le nombre de jours doit être supérieur à 0.",
    };
  }

  const existingDays = await getTotalAbsenceDaysForYear(
    agentId,
    year,
    excludeId,
  );
  const totalDays = existingDays + requestedDays;

  if (totalDays > ANNUAL_ABSENCE_LIMIT) {
    return {
      valid: false,
      message: `Limite annuelle d'absences dépassée (${ANNUAL_ABSENCE_LIMIT} jours). Cette année, l'agent a déjà ${existingDays} jour${existingDays > 1 ? "s" : ""} d'absence.`,
    };
  }

  return { valid: true };
};

exports.getAll = async (req, res) => {
  try {
    const { id_agent, cause } = req.query;
    const filter = {};
    if (id_agent) filter.id_agent = id_agent;
    if (cause) filter.cause = cause;

    const docs = await Absence.find(filter)
      .populate({
        path: "id_agent",
        select: "nom prenoms matricule archived",
        match: { archived: { $ne: true } },
      })
      .sort({ date_deb: -1 });

    const filteredDocs = docs.filter((doc) => doc.id_agent);
    res.json({ success: true, count: filteredDocs.length, data: filteredDocs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.create = async (req, res) => {
  try {
    const validation = await validateAbsenceQuota(
      req.body.id_agent,
      req.body.date_deb,
      req.body.nombre_jours,
    );
    if (!validation.valid) {
      return res
        .status(400)
        .json({ success: false, message: validation.message });
    }

    const doc = await Absence.create(req.body);
    const populated = await Absence.findById(doc._id).populate(
      "id_agent",
      "nom prenoms matricule",
    );

    const agent = await Agent.findById(req.body.id_agent);
    if (agent) {
      await refreshAgentSituationFromLeaves(agent);
    }

    res.status(201).json({ success: true, data: populated });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

exports.update = async (req, res) => {
  try {
    const existing = await Absence.findById(req.params.id);
    if (!existing)
      return res.status(404).json({ success: false, message: "Introuvable" });

    const agentId = req.body.id_agent || existing.id_agent;
    const dateDeb = req.body.date_deb || existing.date_deb;
    const nombreJours = req.body.nombre_jours ?? existing.nombre_jours;

    const validation = await validateAbsenceQuota(
      agentId,
      dateDeb,
      nombreJours,
      existing._id,
    );
    if (!validation.valid) {
      return res
        .status(400)
        .json({ success: false, message: validation.message });
    }

    const doc = await Absence.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).populate("id_agent", "nom prenoms matricule");
    if (!doc)
      return res.status(404).json({ success: false, message: "Introuvable" });

    const agent = await Agent.findById(doc.id_agent);
    if (agent) {
      await refreshAgentSituationFromLeaves(agent);
    }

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
