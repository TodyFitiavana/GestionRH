const User = require("../models/User");

const Statut = require("../models/Statut");
const Grade = require("../models/Grade");
const Categorie = require("../models/Categorie");
const Corps = require("../models/Corps");
const Direction = require("../models/Direction");
const Service = require("../models/Service");
const Fonction = require("../models/Fonction");
const Region = require("../models/Region");

const initializeDatabase = async () => {
  try {
    console.log("🔍 Vérification initialisation...");

    // ======================
    // ADMIN
    // ======================

    const adminExiste = await User.findOne({
      email: "admin@ministere.mg",
    });

    if (!adminExiste) {
      await User.create({
        nom: "Administrateur",

        matricule: "MAT-0000",

        email: "admin@ministere.mg",

        password: "password",

        role: "admin",
      });

      console.log("✅ Administrateur créé");
    } else {
      console.log("ℹ️ Administrateur déjà présent");
    }

    // ======================
    // STATUTS
    // ======================

    if ((await Statut.countDocuments()) === 0) {
      await Statut.insertMany([
        { libelle: "ELD" },
        { libelle: "EFA" },
        { libelle: "EFD" },
        { libelle: "ELT" },
      ]);

      console.log("✅ Statuts créés");
    }

    // ======================
    // GRADES
    // ======================

    if ((await Grade.countDocuments()) === 0) {
      await Grade.insertMany([
        { nom_grade: "STO", ordre: 1 },

        { nom_grade: "Classe I", ordre: 2 },

        { nom_grade: "Classe II", ordre: 3 },

        { nom_grade: "Classe III", ordre: 4 },

        { nom_grade: "Hors Classe", ordre: 5 },
      ]);

      console.log("✅ Grades créés");
    }

    // ======================
    // CATEGORIES
    // ======================

    let categories = await Categorie.find();

    if (categories.length === 0) {
      categories = await Categorie.insertMany([
        { libelle: "CAT 1", niveau: 1 },
        { libelle: "CAT 2", niveau: 2 },
        { libelle: "CAT 3", niveau: 3 },
        { libelle: "CAT 4", niveau: 4 },
        { libelle: "CAT 5", niveau: 5 },
        { libelle: "CAT 6", niveau: 6 },
        { libelle: "CAT 7", niveau: 7 },
        { libelle: "CAT 8", niveau: 8 },
      ]);

      console.log("✅ Catégories créées");
    }

    // ======================
    // FIN
    // ======================

    console.log("🎉 Initialisation terminée");
  } catch (error) {
    console.error("❌ Erreur initialisation:", error.message);
  }
};

module.exports = initializeDatabase;
