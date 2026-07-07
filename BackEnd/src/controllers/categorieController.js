const createCRUD = require("../utils/crudFactory");
const Categorie = require("../models/Categorie");
module.exports = createCRUD(Categorie);
