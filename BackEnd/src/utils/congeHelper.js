const Conge = require("../models/Conge");
const Notification = require("../models/Notification");
const Mission = require("../models/Mission");
const Absence = require("../models/Absence");

const ANNUAL_LEAVE_INCREMENT = 30;
const DEFAULT_ANNUAL_LEAVE_PER_YEAR = 30;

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

const getOrCreateYearEntry = (agent, year) => {
  if (!agent.solde_conge_par_annee) {
    agent.solde_conge_par_annee = [];
  }
  const annee = Number(year);
  let entry = agent.solde_conge_par_annee.find((e) => e.annee === annee);
  if (!entry) {
    entry = {
      annee,
      solde: DEFAULT_ANNUAL_LEAVE_PER_YEAR,
      pris: 0,
    };
    agent.solde_conge_par_annee.push(entry);
  }
  return entry;
};

const getAnnualLeaveEntry = (agent, year) => {
  if (!agent?.solde_conge_par_annee) return null;
  return agent.solde_conge_par_annee.find((e) => e.annee === Number(year));
};

const getAnnualLeaveBalance = (agent, year) => {
  const entry = getAnnualLeaveEntry(agent, year);
  if (!entry) return DEFAULT_ANNUAL_LEAVE_PER_YEAR;
  const pris = entry.pris ?? 0;
  if (entry.solde !== undefined && entry.solde !== null) {
    return entry.solde;
  }
  return Math.max(0, DEFAULT_ANNUAL_LEAVE_PER_YEAR - pris);
};

const syncAgentGlobalLeaveFromYearBalances = (agent) => {
  if (!Array.isArray(agent.solde_conge_par_annee)) return;
  agent.solde_conge = agent.solde_conge_par_annee.reduce(
    (sum, entry) => sum + (entry?.solde || 0),
    0,
  );
  agent.conge_pris = agent.solde_conge_par_annee.reduce(
    (sum, entry) => sum + (entry?.pris || 0),
    0,
  );
};

const updateAnnualLeaveUsage = (agent, year, diff) => {
  const entry = getOrCreateYearEntry(agent, year);
  if (diff > 0) {
    entry.solde = Math.max(0, (entry.solde || 0) - diff);
    entry.pris = (entry.pris || 0) + diff;
  } else {
    entry.solde = (entry.solde || 0) + Math.abs(diff);
    entry.pris = Math.max(0, (entry.pris || 0) + diff);
  }
  syncAgentGlobalLeaveFromYearBalances(agent);
  return entry;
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

  if (!Array.isArray(agent.solde_conge_par_annee)) {
    agent.solde_conge_par_annee = [];
  }

  if (currentYear > lastRenewalYear) {
    for (let y = lastRenewalYear + 1; y <= currentYear; y += 1) {
      if (!agent.solde_conge_par_annee.some((e) => e.annee === y)) {
        agent.solde_conge_par_annee.push({
          annee: y,
          solde: ANNUAL_LEAVE_INCREMENT,
          pris: 0,
        });
      }
    }
    agent.dernier_renouvellement_conge = currentYear;
    modified = true;
  } else if (
    !agent.solde_conge_par_annee.some((e) => e.annee === currentYear)
  ) {
    agent.solde_conge_par_annee.push({
      annee: currentYear,
      solde:
        agent.solde_conge !== undefined
          ? agent.solde_conge
          : ANNUAL_LEAVE_INCREMENT,
      pris: agent.conge_pris !== undefined ? agent.conge_pris : 0,
    });
    modified = true;
  }

  syncAgentGlobalLeaveFromYearBalances(agent);

  if (modified) {
    await agent.save();
  }

  return agent;
};

const createCareerNotificationIfNeeded = async (agent) => {
  if (
    !agent ||
    !agent._id ||
    !agent.date_echelon ||
    !agent.id_grade?.nom_grade
  ) {
    return;
  }

  const referenceDate = agent.date_echelon;
  const yearsSinceNomination = getYearDifference(referenceDate, new Date());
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
  getOrCreateYearEntry,
  getAnnualLeaveEntry,
  getAnnualLeaveBalance,
  updateAnnualLeaveUsage,
  syncAgentGlobalLeaveFromYearBalances,
  DEFAULT_ANNUAL_LEAVE_PER_YEAR,
};
