const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const Document = require("../models/Document");

// Configuration de Multer pour l'upload de fichiers
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, "../uploads");
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, file.fieldname + "-" + uniqueSuffix + ext);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB limit
});

// Créer/Importer un document pour un agent
router.post("/", upload.single("fichier"), async (req, res) => {
  try {
    const { type, id_agent, commentaire } = req.body;
    if (!req.file) {
      return res
        .status(400)
        .json({ success: false, message: "Aucun fichier fourni" });
    }
    if (!type || !id_agent) {
      // Supprimer le fichier si les autres données sont manquantes
      fs.unlinkSync(req.file.path);
      return res
        .status(400)
        .json({
          success: false,
          message: "Le type et l'agent sont obligatoires",
        });
    }

    const sizeInMB = (req.file.size / (1024 * 1024)).toFixed(1);
    const doc = await Document.create({
      nom: req.file.originalname,
      type,
      taille: `${sizeInMB} MB`,
      chemin: `uploads/${req.file.filename}`,
      commentaire: commentaire || "",
      id_agent,
    });

    res.status(201).json({ success: true, data: doc });
  } catch (err) {
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ success: false, message: err.message });
  }
});

// Supprimer un document
router.delete("/:id", async (req, res) => {
  try {
    const doc = await Document.findById(req.params.id);
    if (!doc) {
      return res
        .status(404)
        .json({ success: false, message: "Document introuvable" });
    }

    // Supprimer le fichier du disque
    const filepath = path.join(__dirname, "..", doc.chemin);
    if (fs.existsSync(filepath)) {
      fs.unlinkSync(filepath);
    }

    await Document.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: "Document supprimé avec succès" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
