const createCRUD = require("../utils/crudFactory");
const Corps = require("../models/Corps");
module.exports = createCRUD(Corps, [
  { path: "id_categorie", select: "libelle niveau" },
]);
