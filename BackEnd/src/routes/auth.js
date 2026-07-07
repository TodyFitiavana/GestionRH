const express = require("express");
const router = express.Router();
const { login } = require("../controllers/authController");
const { protect } = require("../middlewares/auth");

// LOGIN
router.post("/login", login);

module.exports = router;
