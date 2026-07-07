const Notification = require("../models/Notification");

const RETIREMENT_AGE = 60;

const calculateAge = (dateNaissance, referenceDate = new Date()) => {
  if (!dateNaissance) return null;

  const birthDate = new Date(dateNaissance);
  const today = new Date(referenceDate);

  if (Number.isNaN(birthDate.getTime())) return null;

  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();

  if (
    monthDiff < 0 ||
    (monthDiff === 0 && today.getDate() < birthDate.getDate())
  ) {
    age -= 1;
  }

  return Math.max(age, 0);
};

const getRetirementDate = (dateNaissance) => {
  if (!dateNaissance) return null;

  const birthDate = new Date(dateNaissance);
  if (Number.isNaN(birthDate.getTime())) return null;

  const retirementDate = new Date(birthDate);
  retirementDate.setFullYear(birthDate.getFullYear() + RETIREMENT_AGE);
  retirementDate.setHours(0, 0, 0, 0);

  return retirementDate;
};

const getRetirementYear = (dateNaissance) => {
  const retirementDate = getRetirementDate(dateNaissance);
  return retirementDate ? retirementDate.getFullYear() : null;
};

const syncRetirementStatus = async (agent, referenceDate = new Date()) => {
  if (!agent || !agent.date_naissance || !agent._id) return agent;

  const retirementDate = getRetirementDate(agent.date_naissance);
  if (!retirementDate) return agent;

  const shouldBeRetired = new Date(referenceDate) >= retirementDate;
  const needsUpdate =
    agent.est_retire !== shouldBeRetired ||
    (!agent.date_retraite && shouldBeRetired);

  if (needsUpdate) {
    agent.est_retire = shouldBeRetired;
    if (shouldBeRetired) {
      agent.date_retraite = retirementDate;
    }
    if (agent.situation !== "retraite" && shouldBeRetired) {
      agent.situation = "retraite";
    }
    await agent.save();
  }

  return agent;
};

const createRetirementNotificationIfNeeded = async (
  agent,
  referenceDate = new Date(),
) => {
  if (!agent || !agent._id || !agent.date_naissance) return;

  const retirementDate = getRetirementDate(agent.date_naissance);
  if (!retirementDate) return;

  const today = new Date(referenceDate);
  const shouldNotify = today >= retirementDate && !agent.est_retire;
  if (!shouldNotify) return;

  const existing = await Notification.findOne({
    agent: agent._id,
    type: "retraite",
  });

  if (!existing) {
    const fullName = [agent.nom, agent.prenoms].filter(Boolean).join(" ");
    const retirementYear = retirementDate.getFullYear();

    await Notification.create({
      type: "retraite",
      message: `${fullName || "Un agent"} va prendre sa retraite en ${retirementYear}.`,
      agent: agent._id,
    });
  }
};

module.exports = {
  RETIREMENT_AGE,
  calculateAge,
  getRetirementDate,
  getRetirementYear,
  syncRetirementStatus,
  createRetirementNotificationIfNeeded,
};
