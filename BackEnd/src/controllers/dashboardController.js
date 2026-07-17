const Agent = require("../models/Agent");
const Conge = require("../models/Conge");
const Absence = require("../models/Absence");
const Mission = require("../models/Mission");
const Statut = require("../models/Statut");
const Direction = require("../models/Direction");
const Region = require("../models/Region");

exports.getPublicDashboardStats = async (req, res) => {
  try {
    const [agents, directions, regions, affectationGroups] = await Promise.all([
      Agent.countDocuments(),
      Direction.countDocuments(),
      Region.countDocuments(),
      Agent.aggregate([
        { $group: { _id: "$affectation", total: { $sum: 1 } } },
      ]),
    ]);

    const regional =
      affectationGroups.find((g) => g._id === "regional")?.total || 0;
    const centrale =
      affectationGroups.find((g) => g._id === "centrale")?.total || 0;

    res.json({
      success: true,
      data: {
        agents,
        directions,
        regions,
        regional,
        centrale,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Erreur récupération des statistiques publiques",
      error: error.message,
    });
  }
};

exports.getDashboardStats = async (req, res) => {
  try {
    const [
      totalAgents,
      actifs,
      congesCount,
      missionCount,
      absencesCount,
      sexeGroups,
      statutGroups,
      directionGroups,
      affectationGroups,
      recentConges,
      recentAbsences,
      recentMissions,
    ] = await Promise.all([
      Agent.countDocuments({ archived: { $ne: true } }),
      Agent.countDocuments({ archived: { $ne: true }, situation: "actif" }),
      Agent.countDocuments({ situation: "conge", archived: { $ne: true } }),
      Agent.countDocuments({ situation: "mission", archived: { $ne: true } }),
      Absence.aggregate([
        { $match: { cause: "Non justifiée" } },
        {
          $lookup: {
            from: "agents",
            localField: "id_agent",
            foreignField: "_id",
            as: "agent",
          },
        },
        { $unwind: "$agent" },
        { $match: { "agent.archived": { $ne: true } } },
        { $count: "total" },
      ]),
      Agent.aggregate([
        { $match: { archived: { $ne: true } } },
        { $group: { _id: "$sexe", total: { $sum: 1 } } },
      ]),
      Agent.aggregate([
        { $match: { archived: { $ne: true } } },
        { $group: { _id: "$id_statut", total: { $sum: 1 } } },
        {
          $lookup: {
            from: "statuts",
            localField: "_id",
            foreignField: "_id",
            as: "statut",
          },
        },
        { $unwind: { path: "$statut", preserveNullAndEmptyArrays: true } },
        {
          $project: {
            statut: { $ifNull: ["$statut.libelle", "Inconnu"] },
            total: 1,
            _id: 0,
          },
        },
      ]),
      Agent.aggregate([
        { $match: { archived: { $ne: true } } },
        { $group: { _id: "$id_direction", total: { $sum: 1 } } },
        {
          $lookup: {
            from: "directions",
            localField: "_id",
            foreignField: "_id",
            as: "direction",
          },
        },
        { $unwind: { path: "$direction", preserveNullAndEmptyArrays: true } },
        {
          $project: {
            direction: { $ifNull: ["$direction.code_direction", "Inconnu"] },
            total: 1,
            _id: 0,
          },
        },
      ]),
      // aggregation by affectation (regional / centrale)
      Agent.aggregate([
        { $match: { archived: { $ne: true } } },
        { $group: { _id: "$affectation", total: { $sum: 1 } } },
      ]),
      Conge.find()
        .populate({
          path: "id_agent",
          select: "nom prenoms",
          match: { archived: { $ne: true } },
        })
        .sort({ createdAt: -1 })
        .limit(5),
      Absence.find()
        .populate({
          path: "id_agent",
          select: "nom prenoms",
          match: { archived: { $ne: true } },
        })
        .sort({ createdAt: -1 })
        .limit(5),
      Mission.find()
        .populate({
          path: "agents",
          select: "nom prenoms",
          match: { archived: { $ne: true } },
        })
        .sort({ createdAt: -1 })
        .limit(5),
    ]);

    // Parse sex counts
    const hommes = sexeGroups.find((g) => g._id === "M")?.total || 0;
    const femmes = sexeGroups.find((g) => g._id === "F")?.total || 0;

    // Parse affectation counts
    const regional =
      affectationGroups.find((g) => g._id === "regional")?.total || 0;
    const centrale =
      affectationGroups.find((g) => g._id === "centrale")?.total || 0;

    // Build activities
    const activitiesList = [];

    recentConges.forEach((c, index) => {
      if (c.id_agent) {
        activitiesList.push({
          id: `conge-${c._id || index}`,
          agent: `${c.id_agent.nom} ${c.id_agent.prenoms}`,
          action: `Demande de congé (${c.type_conge})`,
          date: c.date_deb
            ? new Date(c.date_deb).toISOString().split("T")[0]
            : "N/A",
          par: "Système",
          statut:
            c.statut === "en_cours"
              ? "en_cours"
              : c.statut === "refuse"
                ? "absent"
                : "valide",
          rawDate: c.createdAt || c.date_deb || new Date(),
        });
      }
    });

    recentAbsences.forEach((a, index) => {
      if (a.id_agent) {
        activitiesList.push({
          id: `absence-${a._id || index}`,
          agent: `${a.id_agent.nom} ${a.id_agent.prenoms}`,
          action: `Absence signalée (${a.cause})`,
          date: a.date ? new Date(a.date).toISOString().split("T")[0] : "N/A",
          par: "RH",
          statut: a.cause === "Non justifiée" ? "absent" : "valide",
          rawDate: a.createdAt || a.date || new Date(),
        });
      }
    });

    recentMissions.forEach((m, index) => {
      if (m.agents && m.agents.length > 0) {
        const agentNames = m.agents
          .map((a) => `${a.nom} ${a.prenoms}`)
          .join(", ");
        activitiesList.push({
          id: `mission-${m._id || index}`,
          agent: agentNames,
          action: `Mission à ${m.localisation} (${m.objet})`,
          date: m.date_deb
            ? new Date(m.date_deb).toISOString().split("T")[0]
            : "N/A",
          par: "Directeur",
          statut:
            m.statut === "en_cours"
              ? "en_cours"
              : m.statut === "termine"
                ? "valide"
                : "mission",
          rawDate: m.createdAt || m.date_deb || new Date(),
        });
      }
    });

    // Sort by rawDate desc
    activitiesList.sort((a, b) => new Date(b.rawDate) - new Date(a.rawDate));
    const activites = activitiesList.slice(0, 5);

    // Ensure we have stats object matching frontend expectations
    const stats = {
      totalAgents,
      actifs,
      conges: congesCount,
      mission: missionCount,
      absences: absencesCount,
    };

    res.json({
      success: true,
      stats,
      affectation: { regional, centrale },
      sexe: {
        hommes,
        femmes,
      },
      agentsParDirection: directionGroups,
      agentsParStatut: statutGroups,
      activites,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Erreur dashboard",
      error: error.message,
    });
  }
};
