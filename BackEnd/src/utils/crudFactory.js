// Factory qui génère les CRUD pour tous les modèles simples
const createCRUD = (Model, populateOptions = []) => {
  // ── GET tous ───────────────────────────────────────────────
  const getAll = async (req, res) => {
    try {
      let query = Model.find();
      populateOptions.forEach((opt) => {
        query = query.populate(opt);
      });
      const docs = await query.sort({ createdAt: -1 });
      res.json({ success: true, count: docs.length, data: docs });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  };

  // ── GET un ────────────────────────────────────────────────
  const getOne = async (req, res) => {
    try {
      let query = Model.findById(req.params.id);
      populateOptions.forEach((opt) => {
        query = query.populate(opt);
      });
      const doc = await query;
      if (!doc)
        return res.status(404).json({ success: false, message: "Introuvable" });
      res.json({ success: true, data: doc });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  };

  // ── CREATE ────────────────────────────────────────────────
  const create = async (req, res) => {
    try {
      const doc = await Model.create(req.body);
      // Populate après création
      let populated = doc;
      if (populateOptions.length > 0) {
        await Model.populate(doc, populateOptions);
        populated = doc;
      }
      res.status(201).json({ success: true, data: populated });
    } catch (err) {
      if (err.code === 11000) {
        const field = Object.keys(err.keyValue)[0];
        return res.status(409).json({
          success: false,
          message: `La valeur du champ "${field}" existe déjà`,
        });
      }
      res.status(400).json({ success: false, message: err.message });
    }
  };

  // ── UPDATE ────────────────────────────────────────────────
  const update = async (req, res) => {
    try {
      const doc = await Model.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true,
      });
      if (!doc)
        return res.status(404).json({ success: false, message: "Introuvable" });
      // Populate après mise à jour
      if (populateOptions.length > 0) {
        await Model.populate(doc, populateOptions);
      }
      res.json({ success: true, data: doc });
    } catch (err) {
      res.status(400).json({ success: false, message: err.message });
    }
  };

  // ── DELETE ────────────────────────────────────────────────
  const remove = async (req, res) => {
    try {
      const doc = await Model.findByIdAndDelete(req.params.id);
      if (!doc)
        return res.status(404).json({ success: false, message: "Introuvable" });
      res.json({ success: true, message: "Supprimé avec succès" });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  };

  return { getAll, getOne, create, update, remove };
};

module.exports = createCRUD;
