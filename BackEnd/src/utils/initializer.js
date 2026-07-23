const User = require("../models/User");

const Statut = require("../models/Statut");
const Grade = require("../models/Grade");
const Categorie = require("../models/Categorie");

const initializeDatabase = async () => {
  try {
    // Vérifier si un admin existe
    const adminExiste = await User.findOne({
      role: "admin",
    });

    if (adminExiste) {
      console.log("✅ Base déjà initialisée");

      return;
    }

    console.log("⚙️ Initialisation de la base...");

    // Création admin
    const admin = new User({
      nom: "Administrateur",

      matricule: "MAT-0000",

      email: "admin@ministere.mg",

      password: "password",

      role: "admin",
    });

    await admin.save();

    console.log("✅ Compte administrateur créé");

    /*
          Ici on pourra ajouter :
          Statuts
          Grades
          Catégories
          Directions
          Services
          Fonctions
        */

    console.log("🎉 Initialisation terminée");
  } catch (error) {
    console.error("❌ Erreur initialisation:", error.message);
  }
};

module.exports = initializeDatabase;
