
const pool = require("../config/db");

// Student: Confirm assignment submission
const confirmSubmission = async (req, res) => {
  try {
    const { assignment_id, group_id, confirmation } = req.body;

    if (confirmation !== true) {
      return res.status(400).json({
        message: "Please confirm that you have submitted the assignment"
      });
    }

    // Verify student belongs to this group
    const membership = await pool.query(
      `SELECT id FROM group_members
       WHERE group_id = $1 AND user_id = $2`,
      [group_id, req.user.id]
    );

    if (!membership.rows.length) {
      return res.status(403).json({ message: "You are not a member of this group" });
    }

    // Verify assignment is assigned to this group
    const assigned = await pool.query(
      `SELECT id FROM assigned_groups
       WHERE assignment_id = $1 AND group_id = $2`,
      [assignment_id, group_id]
    );

    if (!assigned.rows.length) {
      return res.status(404).json({ message: "Assignment not found for this group" });
    }

    const result = await pool.query(
      `INSERT INTO submissions
       (assignment_id, group_id, confirmed_by, status, submitted_at)
       VALUES ($1, $2, $3, 'submitted', CURRENT_TIMESTAMP)
       ON CONFLICT (assignment_id, group_id)
       DO UPDATE SET
         confirmed_by = EXCLUDED.confirmed_by,
         status = 'submitted',
         submitted_at = CURRENT_TIMESTAMP
       RETURNING *`,
      [assignment_id, group_id, req.user.id]
    );

    res.json({
      message: "Submission confirmed successfully",
      submission: result.rows[0]
    });
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: "Could not confirm submission" });
  }
};

// Student: View group submission status
const getMySubmissions = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT s.*, a.title, a.due_date, g.group_name
       FROM submissions s
       JOIN assignments a ON a.id = s.assignment_id
       JOIN groups g ON g.id = s.group_id
       JOIN group_members gm ON gm.group_id = g.id
       WHERE gm.user_id = $1
       ORDER BY s.submitted_at DESC`,
      [req.user.id]
    );

    res.json(result.rows);
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: "Could not fetch submissions" });
  }
};

// Admin: View all submission records
const getAllSubmissions = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT s.*, a.title, g.group_name,
              u.name AS confirmed_by_name,
              u.email AS confirmed_by_email
       FROM submissions s
       JOIN assignments a ON a.id = s.assignment_id
       JOIN groups g ON g.id = s.group_id
       LEFT JOIN users u ON u.id = s.confirmed_by
       ORDER BY s.submitted_at DESC`
    );

    res.json(result.rows);
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: "Could not fetch submissions" });
  }
};

module.exports = {
  confirmSubmission,
  getMySubmissions,
  getAllSubmissions
};
