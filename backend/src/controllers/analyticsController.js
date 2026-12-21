
const pool = require("../config/db");

const getAnalytics = async (req, res) => {
  try {
    const [
      students,
      groups,
      assignments,
      submissions,
      performance,
    ] = await Promise.all([
      pool.query("SELECT COUNT(*) FROM users WHERE role = 'student'"),
      pool.query("SELECT COUNT(*) FROM groups"),
      pool.query("SELECT COUNT(*) FROM assignments"),
      pool.query(`
        SELECT COUNT(*) 
        FROM submissions s
        INNER JOIN assigned_groups ag
          ON ag.assignment_id = s.assignment_id
          AND ag.group_id = s.group_id
        WHERE s.status = 'submitted'
      `),
      pool.query(`
        SELECT
          g.id,
          g.group_name,
          COUNT(ag.id)::int AS total_assignments,
          COUNT(s.id)::int AS submitted_assignments
        FROM groups g
        LEFT JOIN assigned_groups ag ON ag.group_id = g.id
        LEFT JOIN submissions s
          ON s.group_id = ag.group_id
          AND s.assignment_id = ag.assignment_id
          AND s.status = 'submitted'
        GROUP BY g.id, g.group_name
        ORDER BY g.id
      `),
    ]);

    const totalAssigned = await pool.query(
      "SELECT COUNT(*) FROM assigned_groups"
    );

    const total = Number(totalAssigned.rows[0].count);
    const submitted = Number(submissions.rows[0].count);

    res.json({
      total_students: Number(students.rows[0].count),
      total_groups: Number(groups.rows[0].count),
      total_assignments: Number(assignments.rows[0].count),
      total_assigned: total,
      submitted_count: submitted,
      pending_count: total - submitted,
      group_performance: performance.rows,
    });
  } catch (error) {
    console.error("Analytics error:", error);
    res.status(500).json({ message: "Failed to fetch analytics" });
  }
};

module.exports = { getAnalytics };
