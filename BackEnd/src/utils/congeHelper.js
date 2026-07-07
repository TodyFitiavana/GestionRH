const Conge = require("../models/Conge");
const Notification = require("../models/Notification");

const ANNUAL_LEAVE_INCREMENT = 30;

const getYearDifference = (fromDate, toDate) => {
  const from = new Date(fromDate);
  const to = new Date(toDate);
  let years = to.getFullYear() - from.getFullYear();

  if (
    to.getMonth() < from.getMonth() ||
    (to.getMonth() === from.getMonth() && to.getDate() < from.getDate())
  ) {
    years -= 1;
  }

  return Math.max(years, 0);
};

const renewAgentLeaveBalanceIfNeeded = async (agent) => {
  const currentYear = new Date().getFullYear();
  let modified = false;

  if (agent.solde_conge === undefined || agent.solde_conge === null) {
    agent.solde_conge = ANNUAL_LEAVE_INCREMENT;
    modified = true;
  }

  if (agent.conge_pris === undefined || agent.conge_pris === null) {
    agent.conge_pris = 0;
    modified = true;
  }

  let lastRenewalYear = agent.dernier_renouvellement_conge;
  if (!lastRenewalYear) {
    if (agent.date_recrutement) {
      lastRenewalYear = new Date(agent.date_recrutement).getFullYear();
    } else if (agent.createdAt) {
      lastRenewalYear = new Date(agent.createdAt).getFullYear();
    } else {
      lastRenewalYear = currentYear;
    }
    agent.dernier_renouvellement_conge = lastRenewalYear;
    modified = true;
  }

  if (currentYear > lastRenewalYear) {
    const yearsDiff = currentYear - lastRenewalYear;
    agent.solde_conge += ANNUAL_LEAVE_INCREMENT * yearsDiff;
    agent.dernier_renouvellement_conge = currentYear;
    modified = true;
  }

  if (modified) {
    await agent.save();
  }

  return agent;
};

const createCareerNotificationIfNeeded = async (agent) => {
  if (
    !agent ||
    !agent._id ||
    !agent.date_nomination ||
    !agent.id_grade?.nom_grade
  ) {
    return;
  }

  const yearsSinceNomination = getYearDifference(
    agent.date_nomination,
    new Date(),
  );
  let type;
  let message;

  const gradeName = String(agent.id_grade.nom_grade).trim();
  if (gradeName === "STO") {
    if (yearsSinceNomination < 1) {
      return;
    }
    type = "stage_termine";
    message = `L'agent ${agent.nom} ${agent.prenoms} a terminé son stage STO.`;
  } else if (agent.id_echelon?.anciennete > 0) {
    if (yearsSinceNomination < agent.id_echelon.anciennete) {
      return;
    }
    type = "echelon_termine";
    message = `L'agent ${agent.nom} ${agent.prenoms} a terminé ${gradeName}, échelon ${agent.id_echelon.echelon}.`;
  } else {
    return;
  }

  const alreadyCreated = await Notification.findOne({
    agent: agent._id,
    type,
    message,
  });

  if (!alreadyCreated) {
    await Notification.create({ type, message, agent: agent._id });
  }
};

const refreshAgentSituationFromLeaves = async (agent) => {
  if (!agent) return agent;
  const now = new Date();
  const activeLeaveExists = await Conge.exists({
    id_agent: agent._id,
    statut: "en_cours",
    date_deb: { $lte: now },
    date_fin: { $gte: now },
  });

  if (activeLeaveExists && agent.situation !== "conge") {
    agent.situation = "conge";
    await agent.save();
  } else if (!activeLeaveExists && agent.situation === "conge") {
    agent.situation = "actif";
    await agent.save();
  }

  return agent;
};

module.exports = {
  renewAgentLeaveBalanceIfNeeded,
  refreshAgentSituationFromLeaves,
  createCareerNotificationIfNeeded,
};
