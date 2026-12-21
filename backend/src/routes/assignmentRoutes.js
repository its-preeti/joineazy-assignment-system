const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");

const {
  createAssignment,
  getAssignments,
  getAllAssignments,
  updateAssignment,
  deleteAssignment,
} = require("../controllers/assignmentController");

router.use(protect);

router.get("/", getAssignments);
router.get("/all", allowRoles("admin"), getAllAssignments);

router.post("/", allowRoles("admin"), createAssignment);
router.put("/:id", allowRoles("admin"), updateAssignment);
router.delete("/:id", allowRoles("admin"), deleteAssignment);

module.exports = router;