
const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");

const {
  confirmSubmission,
  getMySubmissions,
  getAllSubmissions
} = require("../controllers/submissionController");

router.use(protect);

router.post("/confirm", confirmSubmission);
router.get("/my", getMySubmissions);
router.get("/all", allowRoles("admin"), getAllSubmissions);

module.exports = router;
