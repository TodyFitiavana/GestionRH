const createCRUD = require("../utils/crudFactory");
const Service = require("../models/Service");
module.exports = createCRUD(Service, [
  { path: "id_direction", select: "nom_direction code_direction" },
]);
