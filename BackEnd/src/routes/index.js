const express = require("express");
const router = express.Router();

// Définir les routes
router.use("/auth", require("./auth"));
router.use("/dashboard", require("./dashboard"));
router.use("/agents", require("./agents"));
router.use("/statuts", require("./statuts"));
router.use("/grades", require("./grades"));
router.use("/echelons", require("./echelons"));
router.use("/corps", require("./corps"));
router.use("/categories", require("./categories"));
router.use("/fonctions", require("./fonctions"));
router.use("/directions", require("./directions"));
router.use("/services", require("./services"));
router.use("/avancements", require("./avancements"));
router.use("/conges", require("./conges"));
router.use("/absences", require("./absences"));
router.use("/missions", require("./missions"));
router.use("/notifications", require("./notifications"));
router.use("/documents", require("./documents"));

module.exports = router;
