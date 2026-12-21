const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");

const {
  createGroup,
  addMember,
  getMyGroups,
  getAllGroups,
  getGroupProgress,
  deleteGroup,
} = require("../controllers/groupController");


router.use(protect);
router.delete("/:groupId", deleteGroup);


router.post("/", createGroup);
router.get("/my-groups", getMyGroups);

// Admin: get all groups
router.get("/all", allowRoles("admin"), getAllGroups);

router.post("/:groupId/members", addMember);
router.get("/:groupId/progress", getGroupProgress);

module.exports = router;
