const mongoose = require("mongoose");
const path = require("path");
const Agent = require("../models/Agent");
const Conge = require("../models/Conge");
const connectDB = require("../config/database");

require("dotenv").config({
  path: path.resolve(__dirname, "../../.env"),
});

const runTest = async () => {
  try {
    await connectDB();
    console.log("Connected to MongoDB for testing.");

    // 1. Get or create dummy agent
    let agent = await Agent.findOne({ matricule: "TEST-AGENT-1" });
    if (!agent) {
      // Find a valid Statut and Fonction from the DB first
      const Statut = require("../models/Statut");
      const Fonction = require("../models/Fonction");
      const statut = await Statut.findOne();
      const fonction = await Fonction.findOne();

      agent = await Agent.create({
        matricule: "TEST-AGENT-1",
        nom: "Test",
        prenoms: "Leave",
        sexe: "M",
        date_recrutement: new Date(),
        id_statut: statut._id,
        id_fonction: fonction._id,
        solde_conge: 30,
        conge_pris: 0,
      });
      console.log("Created dummy test agent.");
    } else {
      agent.solde_conge = 30;
      agent.conge_pris = 0;
      await agent.save();
      console.log("Reset test agent to 30 days balance.");
    }

    console.log(`Initial Agent Solde: ${agent.solde_conge}j, Pris: ${agent.conge_pris}j`);

    // 2. Mock controllers/congeController actions
    const congeController = require("../controllers/congeController");

    const reqCreate = {
      body: {
        id_agent: agent._id.toString(),
        type_conge: "Annuel",
        date_deb: "2026-07-01",
        date_fin: "2026-07-05", // 5 days
        statut: "en_attente",
      }
    };

    let congeDoc;
    const resCreate = {
      status: (code) => ({
        json: (data) => {
          if (data.success) {
            congeDoc = data.data;
            console.log(`Created leave request of 5 days. Status: ${congeDoc.statut}`);
          } else {
            console.error("Create failed:", data.message);
          }
        }
      })
    };

    await congeController.create(reqCreate, resCreate);

    // Refresh agent
    agent = await Agent.findById(agent._id);
    console.log(`After request creation (pending): Solde: ${agent.solde_conge}j (Expected: 30), Pris: ${agent.conge_pris}j (Expected: 0)`);

    // 3. Approve leave request
    const reqUpdate = {
      params: { id: congeDoc._id.toString() },
      body: { statut: "en_cours" }
    };

    const resUpdate = {
      json: async (data) => {
        if (data.success) {
          console.log(`Approved leave request. Status: ${data.data.statut}`);
        } else {
          console.error("Update failed:", data.message);
        }
      },
      status: (code) => ({
        json: (data) => console.error("Update status error:", data.message)
      })
    };

    await congeController.update(reqUpdate, resUpdate);

    // Refresh agent
    agent = await Agent.findById(agent._id);
    console.log(`After approval (en_cours): Solde: ${agent.solde_conge}j (Expected: 25), Pris: ${agent.conge_pris}j (Expected: 5)`);

    // 4. Remove leave request (refund)
    const reqRemove = {
      params: { id: congeDoc._id.toString() }
    };

    const resRemove = {
      json: (data) => {
        if (data.success) {
          console.log("Deleted leave request.");
        } else {
          console.error("Remove failed:", data.message);
        }
      }
    };

    await congeController.remove(reqRemove, resRemove);

    // Refresh agent
    agent = await Agent.findById(agent._id);
    console.log(`After deletion: Solde: ${agent.solde_conge}j (Expected: 30), Pris: ${agent.conge_pris}j (Expected: 0)`);

    // Clean up
    await Agent.deleteOne({ _id: agent._id });
    console.log("Cleanup test agent.");

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error("Test error:", error);
    await mongoose.connection.close();
    process.exit(1);
  }
};

runTest();
