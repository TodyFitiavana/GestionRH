const Conge = require("../models/Conge");
const Agent = require("../models/Agent");
const Notification = require("../models/Notification");
const {
  renewAgentLeaveBalanceIfNeeded,
  refreshAgentSituationFromLeaves,
  getAnnualLeaveBalance,
  updateAnnualLeaveUsage,
} = require("../utils/congeHelper");

const getDurationInDays = (deb, fin) => {
  if (!deb || !fin) return 0;
  return Math.ceil((new Date(fin) - new Date(deb)) / (1000 * 60 * 60 * 24)) + 1;
};

const MAX_TOTAL_CONGES = 30;

const getTotalTakenExcluding = async (agentId, excludeId = null) => {
  const conges = await Conge.find({
    id_agent: agentId,
    statut: { $ne: "refuse" },
  });
  let total = 0;
  for (const c of conges) {
    if (excludeId && String(c._id) === String(excludeId)) continue;
    total += getDurationInDays(c.date_deb, c.date_fin);
  }
  return total;
};

const getTotalTakenInYearExcluding = async (
  agentId,
  year,
  excludeId = null,
) => {
  const conges = await Conge.find({
    id_agent: agentId,
    statut: { $ne: "refuse" },
  });
  let total = 0;
  for (const c of conges) {
    if (excludeId && String(c._id) === String(excludeId)) continue;
    const congeYear = c.annee_conge
      ? Number(c.annee_conge)
      : c.date_deb
        ? new Date(c.date_deb).getFullYear()
        : null;
    if (congeYear && Number(congeYear) === Number(year)) {
      total += getDurationInDays(c.date_deb, c.date_fin);
    }
  }
  return total;
};

// Les statuts actifs (qui déduisent le solde) sont tous les statuts sauf "refuse"
const isLeaveActive = (statut) => {
  return statut !== "refuse";
};

const isAnnualLeave = (type_conge) => {
  return type_conge === "Annuel";
};

exports.getAll = async (req, res) => {
  try {
    const { id_agent, statut, type_conge } = req.query;
    const filter = {};
    if (id_agent) filter.id_agent = id_agent;
    if (statut) filter.statut = statut;
    if (type_conge) filter.type_conge = type_conge;

    const docs = await Conge.find(filter)
      .populate({ path: "id_agent", match: { archived: { $ne: true } } })
      .sort({ date_deb: -1 });

    const filteredDocs = docs.filter((doc) => doc.id_agent);

    for (let doc of filteredDocs) {
      await renewAgentLeaveBalanceIfNeeded(doc.id_agent);
    }

    res.json({ success: true, count: filteredDocs.length, data: filteredDocs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.create = async (req, res) => {
  try {
    const { id_agent, type_conge, date_deb, date_fin, statut, annee_conge } =
      req.body;

    const agent = await Agent.findById(id_agent);
    if (!agent) {
      return res
        .status(404)
        .json({ success: false, message: "Agent introuvable" });
    }

    await renewAgentLeaveBalanceIfNeeded(agent);

    const duration = getDurationInDays(date_deb, date_fin);
    const yearFromDate = date_deb ? new Date(date_deb).getFullYear() : null;
    const requestedYear = annee_conge ? Number(annee_conge) : yearFromDate;

    const initialStatut = statut || "en_attente";
    const willBeActive = isLeaveActive(initialStatut);

    // Vérifier le plafond annuel de congés (30 jours) pour l'année demandée
    if (willBeActive) {
      const totalTakenForYear = await getTotalTakenInYearExcluding(
        id_agent,
        requestedYear,
        null,
      );
      if (totalTakenForYear + duration > MAX_TOTAL_CONGES) {
        return res.status(400).json({
          success: false,
          message: `La demande dépasse le plafond annuel de ${MAX_TOTAL_CONGES} jours pour ${requestedYear} (déjà pris: ${totalTakenForYear} jours, durée demandée: ${duration} jours).`,
        });
      }
    }

    if (!requestedYear || Number.isNaN(requestedYear)) {
      return res.status(400).json({
        success: false,
        message: "L'année du congé est requise.",
      });
    }
    const availableByYear = getAnnualLeaveBalance(agent, requestedYear);
    if (duration > availableByYear) {
      return res.status(400).json({
        success: false,
        message: `Le solde restant de l'agent pour ${requestedYear} est insuffisant (Disponible: ${availableByYear} jours, durée demandée: ${duration} jours).`,
      });
    }
    req.body.annee_conge = requestedYear;

    req.body.solde_avant = agent.solde_conge;

    const doc = await Conge.create(req.body);

    // Mettre à jour la situation de l'agent si le congé est réellement actif aujourd'hui
    if (willBeActive) {
      updateAnnualLeaveUsage(agent, req.body.annee_conge, duration);
      await agent.save();
    }
    await refreshAgentSituationFromLeaves(agent);

    const populated = await Conge.findById(doc._id).populate("id_agent");
    res.status(201).json({ success: true, data: populated });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

exports.update = async (req, res) => {
  try {
    const conge = await Conge.findById(req.params.id);
    if (!conge) {
      return res.status(404).json({ success: false, message: "Introuvable" });
    }

    const agent = await Agent.findById(conge.id_agent);
    if (!agent) {
      return res
        .status(404)
        .json({ success: false, message: "Agent introuvable" });
    }

    await renewAgentLeaveBalanceIfNeeded(agent);

    const oldStatut = conge.statut;
    const newStatut = req.body.statut || oldStatut;
    const oldType = conge.type_conge;
    const newType = req.body.type_conge || oldType;
    const newDateDeb = req.body.date_deb || conge.date_deb;
    const newDateFin = req.body.date_fin || conge.date_fin;
    const newYearFromDate = newDateDeb
      ? new Date(newDateDeb).getFullYear()
      : null;
    const requestedYear = req.body.annee_conge
      ? Number(req.body.annee_conge)
      : newYearFromDate;

    const oldDuration = getDurationInDays(conge.date_deb, conge.date_fin);
    const newDuration = getDurationInDays(newDateDeb, newDateFin);

    const wasActive = isLeaveActive(oldStatut);
    const isNowActive = isLeaveActive(newStatut);

    // Vérifier le plafond annuel de congés (30 jours) pour l'année demandée
    const totalExclYear = await getTotalTakenInYearExcluding(
      agent._id,
      requestedYear,
      conge._id,
    );
    const newTotalYear = isNowActive
      ? totalExclYear + newDuration
      : totalExclYear;
    if (newTotalYear > MAX_TOTAL_CONGES) {
      return res.status(400).json({
        success: false,
        message: `La modification entraîne un dépassement du plafond annuel de ${MAX_TOTAL_CONGES} jours pour ${requestedYear} (total après modification: ${newTotalYear} jours).`,
      });
    }

    if (!wasActive && isNowActive) {
      // Refusé -> Actif (ex: d'un refusé à en_attente ou en_cours)
      if (!requestedYear || Number.isNaN(requestedYear)) {
        return res.status(400).json({
          success: false,
          message: "L'année du congé est requise.",
        });
      }
      const year = requestedYear;
      const availableByYear = getAnnualLeaveBalance(agent, year);
      if (newDuration > availableByYear) {
        return res.status(400).json({
          success: false,
          message: `Le solde restant de l'agent pour ${year} est insuffisant (Disponible: ${availableByYear} jours, durée demandée: ${newDuration} jours).`,
        });
      }
      updateAnnualLeaveUsage(agent, year, newDuration);
      await agent.save();
    } else if (wasActive && !isNowActive) {
      // Actif -> Refusé
      const year = conge.annee_conge || new Date(conge.date_deb).getFullYear();
      updateAnnualLeaveUsage(agent, year, -oldDuration);
      await agent.save();
    } else if (wasActive && isNowActive) {
      // Reste actif, ajustement si modification
      if (!requestedYear || Number.isNaN(requestedYear)) {
        return res.status(400).json({
          success: false,
          message: "L'année du congé est requise.",
        });
      }
      const year = requestedYear;
      const oldYear =
        conge.annee_conge || new Date(conge.date_deb).getFullYear();
      if (oldYear === year) {
        const diff = newDuration - oldDuration;
        const availableByYear = getAnnualLeaveBalance(agent, year);
        if (diff > availableByYear) {
          return res.status(400).json({
            success: false,
            message: `Le solde restant de l'agent pour ${year} est insuffisant (Disponible: ${availableByYear} jours, durée demandée: ${newDuration} jours).`,
          });
        }
        updateAnnualLeaveUsage(agent, year, diff);
        await agent.save();
      } else {
        updateAnnualLeaveUsage(agent, oldYear, -oldDuration);
        const availableByYear = getAnnualLeaveBalance(agent, year);
        if (newDuration > availableByYear) {
          return res.status(400).json({
            success: false,
            message: `Le solde restant de l'agent pour ${year} est insuffisant (Disponible: ${availableByYear} jours, durée demandée: ${newDuration} jours).`,
          });
        }
        updateAnnualLeaveUsage(agent, year, newDuration);
        await agent.save();
      }
    }

    // Sauvegarder le solde_avant dans la demande si non défini
    if (req.body.solde_avant === undefined) {
      req.body.solde_avant =
        agent.solde_conge +
        (newType === "Annuel" && isNowActive ? newDuration : 0);
    }

    Object.assign(conge, req.body);
    const doc = await conge.save();

    await refreshAgentSituationFromLeaves(agent);

    // Créer une notification lorsque le congé est terminé
    if (req.body.statut === "termine") {
      try {
        const finishedDate = doc.date_fin
          ? doc.date_fin.toISOString
            ? doc.date_fin.toISOString()
            : String(doc.date_fin)
          : "";
        await Notification.create({
          type: "conge_termine",
          message: `Le congé de ${doc.id_agent?.nom || ""} ${doc.id_agent?.prenoms || ""} est terminé le ${finishedDate}`,
          conge: doc._id,
          agent: doc.id_agent,
        });
      } catch (e) {
        // eslint-disable-next-line no-console
        console.error("Erreur création notification:", e?.message || e);
      }
    }

    const populated = await Conge.findById(doc._id).populate("id_agent");
    res.json({ success: true, data: populated });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

exports.remove = async (req, res) => {
  try {
    const doc = await Conge.findById(req.params.id);
    if (!doc)
      return res.status(404).json({ success: false, message: "Introuvable" });

    const agent = await Agent.findById(doc.id_agent);

    // Rembourser le solde de congés par année si actif
    if (agent && isLeaveActive(doc.statut)) {
      const duration = getDurationInDays(doc.date_deb, doc.date_fin);
      const year = doc.annee_conge || new Date(doc.date_deb).getFullYear();
      updateAnnualLeaveUsage(agent, year, -duration);
      await agent.save();
    }

    // Rafraîchir la situation de l'agent après suppression du congé
    if (agent) {
      await refreshAgentSituationFromLeaves(agent);
    }

    await Conge.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: "Congé supprimé" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
