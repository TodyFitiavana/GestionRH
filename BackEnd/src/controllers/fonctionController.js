const createCRUD = require("../utils/crudFactory");
const Fonction = require("../models/Fonction");
module.exports = createCRUD(Fonction, [
  { path: "id_service", select: "nom_service" },
]);
