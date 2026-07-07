const createCRUD = require("../utils/crudFactory");
const Echelon = require("../models/Echelon");
const Grade = require("../models/Grade");

const base = createCRUD(Echelon, [{ path: "id_grade", select: "nom_grade" }]);

const isStoGrade = async (gradeId) => {
  if (!gradeId) {
    return false;
  }
  const grade = await Grade.findById(gradeId).select("nom_grade");
  return grade?.nom_grade === "STO";
};

exports.getAll = base.getAll;
exports.getOne = base.getOne;

exports.create = async (req, res) => {
  if (await isStoGrade(req.body.id_grade)) {
    return res.status(400).json({
      success: false,
      message: "Le grade STO ne peut pas avoir d'échelon.",
    });
  }
  return base.create(req, res);
};

exports.update = async (req, res) => {
  if (await isStoGrade(req.body.id_grade)) {
    return res.status(400).json({
      success: false,
      message: "Le grade STO ne peut pas avoir d'échelon.",
    });
  }
  return base.update(req, res);
};

exports.remove = base.remove;
