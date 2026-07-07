const createCRUD = require("../utils/crudFactory");
const Grade = require("../models/Grade");

const base = createCRUD(Grade);

exports.getAll = async (req, res) => {
  try {
    const grades = await Grade.find().sort({ ordre: 1, nom_grade: 1 });
    res.json({ success: true, count: grades.length, data: grades });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getOne = base.getOne;
exports.create = base.create;
exports.update = base.update;
exports.remove = base.remove;
