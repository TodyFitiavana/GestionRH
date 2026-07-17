const Conge = require("../models/Conge");
const Notification = require("../models/Notification");
const Mission = require("../models/Mission");
const Absence = require("../models/Absence");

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

const getAbsenceEndDate = (absence) => {
  const start = new Date(absence.date_deb || absence.date);
  const days = Number(absence.nombre_jours || 1);
  const end = new Date(start);
  end.setDate(end.getDate() + days - 1);
  return end;
};

const hasActiveAbsence = async (agent) => {
  const now = new Date();
  const absences = await Absence.find({
    id_agent: agent._id,
    date_deb: { $lte: now },
  }).lean();
  return absences.some((absence) => {
    const start = new Date(absence.date_deb || absence.date);
    const end = getAbsenceEndDate(absence);
    return start <= now && now <= end;
  });
};

const refreshAgentSituationFromLeaves = async (agent) => {
  if (!agent) return agent;

  const now = new Date();
  const [activeLeaveExists, activeMissionExists, activeAbsenceExists] =
    await Promise.all([
      Conge.exists({
        id_agent: agent._id,
        statut: "en_cours",
        date_deb: { $lte: now },
        date_fin: { $gte: now },
      }),
      Mission.exists({
        agents: agent._id,
        date_deb: { $lte: now },
        date_fin: { $gte: now },
      }),
      hasActiveAbsence(agent),
    ]);

  let nextSituation = agent.situation;

  if (activeLeaveExists) {
    nextSituation = "conge";
  } else if (activeMissionExists) {
    nextSituation = "mission";
  } else if (activeAbsenceExists) {
    nextSituation = "absent";
  } else if (["conge", "mission", "absent"].includes(agent.situation)) {
    nextSituation = "actif";
  }

  if (agent.situation !== nextSituation) {
    agent.situation = nextSituation;
    await agent.save();
  }

  return agent;
};

module.exports = {
  renewAgentLeaveBalanceIfNeeded,
  refreshAgentSituationFromLeaves,
  createCareerNotificationIfNeeded,
};
