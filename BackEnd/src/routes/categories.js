const router = require("express").Router();
const ctrl = require("../controllers/categorieController");
const { protect } = require("../middlewares/auth");
router.get("/", protect, ctrl.getAll);
router.get("/:id", protect, ctrl.getOne);
router.post("/", protect, ctrl.create);
router.put("/:id", protect, ctrl.update);
router.delete("/:id", protect, ctrl.remove);
module.exports = router;
