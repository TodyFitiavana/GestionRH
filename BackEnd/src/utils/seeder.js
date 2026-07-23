const mongoose = require("mongoose");
const path = require("path");

const User = require("../models/User");
const Statut = require("../models/Statut");
const Grade = require("../models/Grade");
const Categorie = require("../models/Categorie");
const Corps = require("../models/Corps");
const Direction = require("../models/Direction");
const Service = require("../models/Service");
const Fonction = require("../models/Fonction");
const Region = require("../models/Region");

require("dotenv").config({
  path: path.resolve(__dirname, "../../.env"),
});

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("✅ Connecté à MongoDB");

    // CLEAN DB
    await Promise.all([
      User.deleteMany({}),
      Statut.deleteMany({}),
      Grade.deleteMany({}),
      Categorie.deleteMany({}),
      Corps.deleteMany({}),
      Direction.deleteMany({}),
      Region.deleteMany({}),
      Service.deleteMany({}),
      Fonction.deleteMany({}),
    ]);

    console.log("🗑️ Collections vidées");

    // ADMIN (IMPORTANT: passe par save pour déclencher bcrypt)
    const admin = new User({
      nom: "Administrateur",
      matricule: "MAT-0000",
      email: "admin@ministere.mg",
      password: "password",
      role: "admin",
    });

    await admin.save();

    console.log("✅ Admin créé");

    // STATUTS
    await Statut.insertMany([
      { libelle: "ELD" },
      { libelle: "EFA" },
      { libelle: "EFD" },
      { libelle: "ELT" },
    ]);

    console.log("🏷️ Statuts créés");

    // GRADES
    await Grade.insertMany([
      { nom_grade: "STO", ordre: 1 },
      { nom_grade: "Classe I", ordre: 2 },
      { nom_grade: "Classe II", ordre: 3 },
      { nom_grade: "Classe III", ordre: 4 },
      { nom_grade: "Hors Classe", ordre: 5 },
      
    ]);

    console.log("🎖️ Grades créés");

    // CATEGORIES
    const cats = await Categorie.insertMany([
      { libelle: "CAT 1", niveau: 1 },
      { libelle: "CAT 2", niveau: 2 },
      { libelle: "CAT 3", niveau: 3 },
      { libelle: "CAT 4", niveau: 4 },
      { libelle: "CAT 5", niveau: 5 },
      { libelle: "CAT 6", niveau: 6 },
      { libelle: "CAT 7", niveau: 7 },
      { libelle: "CAT 8", niveau: 8 },
    ]);

    console.log("📊 Catégories créées");

    const catMap = {};
    cats.forEach((c) => {
      catMap[c.niveau] = c._id;
    });

    // CORPS
    await Corps.insertMany([
      { nom_corps: "Ingénieur", id_categorie: catMap[8] },
      { nom_corps: "Concepteur", id_categorie: catMap[8] },
      { nom_corps: "Réalisateur", id_categorie: catMap[6] },
      { nom_corps: "Réalisateur Adjoint", id_categorie: catMap[5] },
      { nom_corps: "Technicien", id_categorie: catMap[4] },
      { nom_corps: "Encadreur", id_categorie: catMap[3] },
      { nom_corps: "Opérateur", id_categorie: catMap[2] },
      { nom_corps: "Sous-Opérateur", id_categorie: catMap[1] },
    ]);

    console.log("👥 Corps créés");

    // RÉGIONS
    await Region.insertMany([
      { nom_region: "Alaotra-Mangoro", code_region: "AM" },
      { nom_region: "Androy", code_region: "AY" },
      { nom_region: "Anosy", code_region: "AN" },
      { nom_region: "Atsimo-Andrefana", code_region: "AA" },
      { nom_region: "Atsimo-Atsinanana", code_region: "AT" },
      { nom_region: "Atsinanana", code_region: "AS" },
      { nom_region: "Betsiboka", code_region: "BB" },
      { nom_region: "Boeny", code_region: "BO" },
      { nom_region: "Bongolava", code_region: "BG" },
      { nom_region: "Diana", code_region: "DI" },
      { nom_region: "Haute Matsiatra", code_region: "HM" },
      { nom_region: "Ihorombe", code_region: "IH" },
      { nom_region: "Itasy", code_region: "IT" },
      { nom_region: "Melaky", code_region: "ME" },
      { nom_region: "Menabe", code_region: "MB" },
      { nom_region: "Sava", code_region: "SV" },
      { nom_region: "Sofia", code_region: "SF" },
      { nom_region: "Vakinankaratra", code_region: "VK" },
      { nom_region: "Analamanga", code_region: "AMG" },
      { nom_region: "Analanjirofo", code_region: "AR" },
      { nom_region: "Vatovavy", code_region: "VT" },
      { nom_region: "Atsinanana", code_region: "ATI" },
    ]);
    console.log("🗺️ Régions créées");

    // DIRECTIONS
    const dirs = await Direction.insertMany([
      {
        nom_direction: "Direction Ressources Humaines et Formation",
        code_direction: "DRHF",
      },
      {
        nom_direction: "Direction Administrative et Financière",
        code_direction: "DAF",
      },
      {
        nom_direction: "Direction Systèmes d'Information",
        code_direction: "DSI",
      },
      {
        nom_direction: "Direction Communication et Médias",
        code_direction: "DCM",
      },
      { nom_direction: "Direction Planification", code_direction: "DPL" },
      {
        nom_direction: "Direction Juridique et Fiscale",
        code_direction: "DJF",
      },
    ]);

    console.log("🏢 Directions créées");

    const dirMap = {};
    dirs.forEach((d) => {
      dirMap[d.code_direction] = d._id;
    });

    // SERVICES
    const svcs = await Service.insertMany([
      {
        nom_service: "Service Gestion du Personnel",
        id_direction: dirMap["DRHF"],
      },
      {
        nom_service: "Service Formation et Développement",
        id_direction: dirMap["DRHF"],
      },
      { nom_service: "Service Comptabilité", id_direction: dirMap["DAF"] },
      {
        nom_service: "Service Budget et Finances",
        id_direction: dirMap["DAF"],
      },
      { nom_service: "Service Infrastructure IT", id_direction: dirMap["DSI"] },
      {
        nom_service: "Service Communication Interne",
        id_direction: dirMap["DCM"],
      },
      {
        nom_service: "Service Planification Stratégique",
        id_direction: dirMap["DPL"],
      },
      {
        nom_service: "Service Affaires Juridiques",
        id_direction: dirMap["DJF"],
      },
    ]);

    console.log("🗂️ Services créés");

    // FONCTIONS
    await Fonction.insertMany([
      { nom_fonction: "Directeur Général", id_service: svcs[0]._id },
      { nom_fonction: "Directeur", id_service: svcs[0]._id },
      { nom_fonction: "Chef de Service", id_service: svcs[0]._id },
      { nom_fonction: "Chef de Bureau", id_service: svcs[1]._id },
      { nom_fonction: "Agent d'exécution", id_service: svcs[1]._id },
      { nom_fonction: "Comptable", id_service: svcs[2]._id },
      { nom_fonction: "Technicien IT", id_service: svcs[4]._id },
      { nom_fonction: "Juriste", id_service: svcs[7]._id },
    ]);

    console.log("💼 Fonctions créées");

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error(error);
    await mongoose.connection.close();
    process.exit(1);
  }
};

seed();
