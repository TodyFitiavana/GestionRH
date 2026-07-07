const router = require("express").Router();
const ctrl = require("../controllers/notificationController");
const { protect } = require("../middlewares/auth");

router.get("/", protect, ctrl.getAll);
router.delete("/:id", protect, ctrl.remove);
router.delete("/", protect, ctrl.removeAll);

module.exports = router;
