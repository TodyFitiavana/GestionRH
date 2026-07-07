const express = require("express");
const router = express.Router();

const {
  getDashboardStats,
  getPublicDashboardStats,
} = require("../controllers/dashboardController");

const { protect } = require("../middlewares/auth");

router.get("/public", getPublicDashboardStats);
router.get("/", protect, getDashboardStats);

module.exports = router;
