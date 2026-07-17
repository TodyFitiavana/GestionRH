const Conge = require("../models/Conge");
const Agent = require("../models/Agent");
const Notification = require("../models/Notification");
const {
  renewAgentLeaveBalanceIfNeeded,
  refreshAgentSituationFromLeaves,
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
    const { id_agent, type_conge, date_deb, date_fin, statut } = req.body;

    const agent = await Agent.findById(id_agent);
    if (!agent) {
      return res
        .status(404)
        .json({ success: false, message: "Agent introuvable" });
    }

    await renewAgentLeaveBalanceIfNeeded(agent);

    const duration = getDurationInDays(date_deb, date_fin);

    const initialStatut = statut || "en_attente";
    const willBeActive = isLeaveActive(initialStatut);

    // Vérifier le plafond global de congés (30 jours)
    if (willBeActive) {
      const totalTaken = await getTotalTakenExcluding(id_agent, null);
      if (totalTaken + duration > MAX_TOTAL_CONGES) {
        return res.status(400).json({
          success: false,
          message: `La demande dépasse le plafond total de ${MAX_TOTAL_CONGES} jours (déjà pris: ${totalTaken} jours, durée demandée: ${duration} jours).`,
        });
      }
    }

    if (isAnnualLeave(type_conge) && duration > agent.solde_conge) {
      return res.status(400).json({
        success: false,
        message: `Le solde restant de l'agent est insuffisant (Disponible: ${agent.solde_conge} jours, durée demandée: ${duration} jours).`,
      });
    }

    req.body.solde_avant = agent.solde_conge;

    const doc = await Conge.create(req.body);

    // Mettre à jour la situation de l'agent si le congé est réellement actif aujourd'hui
    if (willBeActive && isAnnualLeave(type_conge)) {
      agent.solde_conge -= duration;
      agent.conge_pris = (agent.conge_pris || 0) + duration;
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

    const oldDuration = getDurationInDays(conge.date_deb, conge.date_fin);
    const newDuration = getDurationInDays(newDateDeb, newDateFin);

    const wasActive = isLeaveActive(oldStatut);
    const isNowActive = isLeaveActive(newStatut);

    // Vérifier le plafond global de congés (30 jours) pour la modification
    const totalExcl = await getTotalTakenExcluding(agent._id, conge._id);
    const newTotal = isNowActive ? totalExcl + newDuration : totalExcl;
    if (newTotal > MAX_TOTAL_CONGES) {
      return res.status(400).json({
        success: false,
        message: `La modification entraîne un dépassement du plafond total de ${MAX_TOTAL_CONGES} jours (total après modification: ${newTotal} jours).`,
      });
    }

    if (!wasActive && isNowActive) {
      // Refusé -> Actif (ex: d'un refusé à en_attente ou en_cours)
      if (newType === "Annuel") {
        if (newDuration > agent.solde_conge) {
          return res.status(400).json({
            success: false,
            message: `Le solde restant de l'agent est insuffisant (Disponible: ${agent.solde_conge} jours, durée demandée: ${newDuration} jours).`,
          });
        }
        agent.solde_conge -= newDuration;
        agent.conge_pris = (agent.conge_pris || 0) + newDuration;
        await agent.save();
      }
    } else if (wasActive && !isNowActive) {
      // Actif -> Refusé
      if (oldType === "Annuel") {
        agent.solde_conge += oldDuration;
        agent.conge_pris = Math.max(0, (agent.conge_pris || 0) - oldDuration);
        await agent.save();
      }
    } else if (wasActive && isNowActive) {
      // Reste actif, ajustement si modification
      if (oldType !== "Annuel" && newType === "Annuel") {
        if (newDuration > agent.solde_conge) {
          return res.status(400).json({
            success: false,
            message: `Le solde de congé annuel de l'agent est insuffisant (Solde disponible: ${agent.solde_conge} jours, durée demandée: ${newDuration} jours).`,
          });
        }
        agent.solde_conge -= newDuration;
        agent.conge_pris = (agent.conge_pris || 0) + newDuration;
        await agent.save();
      } else if (oldType === "Annuel" && newType !== "Annuel") {
        agent.solde_conge += oldDuration;
        agent.conge_pris = Math.max(0, (agent.conge_pris || 0) - oldDuration);
        await agent.save();
      } else if (oldType === "Annuel" && newType === "Annuel") {
        const diff = newDuration - oldDuration;
        if (diff > agent.solde_conge) {
          return res.status(400).json({
            success: false,
            message: `Le solde restant de l'agent est insuffisant (Disponible: ${agent.solde_conge + oldDuration} jours, durée demandée: ${newDuration} jours).`,
          });
        }
        agent.solde_conge -= diff;
        agent.conge_pris = Math.max(0, (agent.conge_pris || 0) + diff);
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

    // Rembourser le solde de congés annuel si actif
    if (agent && isLeaveActive(doc.statut) && doc.type_conge === "Annuel") {
      const duration = getDurationInDays(doc.date_deb, doc.date_fin);
      agent.solde_conge = (agent.solde_conge || 0) + duration;
      agent.conge_pris = Math.max(0, (agent.conge_pris || 0) - duration);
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
