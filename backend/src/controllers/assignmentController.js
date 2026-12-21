
const pool = require("../config/db");

// Create assignment
const createAssignment = async (req, res) => {
  const client = await pool.connect();

  try {
    const {
      title,
      description,
      due_date,
      onedrive_link,
      group_ids,
      assign_to_all
    } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ message: "Assignment title is required" });
    }

    await client.query("BEGIN");

    const assignment = await client.query(
      `INSERT INTO assignments
       (title, description, due_date, onedrive_link, created_by)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [
        title.trim(),
        description || null,
        due_date || null,
        onedrive_link || null,
        req.user.id
      ]
    );

    let groups;

    if (assign_to_all === true) {
      groups = await client.query("SELECT id FROM groups");
    } else {
      if (!Array.isArray(group_ids) || group_ids.length === 0) {
        await client.query("ROLLBACK");
        return res.status(400).json({ message: "Select at least one group" });
      }

      groups = await client.query(
        "SELECT id FROM groups WHERE id = ANY($1::int[])",
        [group_ids]
      );

      if (groups.rows.length !== new Set(group_ids).size) {
        await client.query("ROLLBACK");
        return res.status(400).json({ message: "One or more groups are invalid" });
      }
    }

    for (const group of groups.rows) {
      await client.query(
        `INSERT INTO assigned_groups (assignment_id, group_id)
         VALUES ($1, $2) ON CONFLICT DO NOTHING`,
        [assignment.rows[0].id, group.id]
      );
    }

    await client.query("COMMIT");

    res.status(201).json({
      message: "Assignment created successfully",
      assignment: assignment.rows[0],
      assigned_group_count: groups.rows.length
    });

  } catch (error) {
    await client.query("ROLLBACK");
    console.error(error.message);
    res.status(500).json({ message: "Could not create assignment" });
  } finally {
    client.release();
  }
};

// Get assignments visible to logged-in student
const getAssignments = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT a.*, ag.group_id, g.group_name,
       CASE WHEN s.status = 'submitted' THEN true ELSE false END AS is_submitted
       FROM assignments a
       JOIN assigned_groups ag ON ag.assignment_id = a.id
       JOIN groups g ON g.id = ag.group_id
       JOIN group_members gm ON gm.group_id = ag.group_id
       LEFT JOIN submissions s
         ON s.assignment_id = a.id AND s.group_id = ag.group_id
       WHERE gm.user_id = $1
       ORDER BY a.created_at DESC`,
      [req.user.id]
    );

    res.json(result.rows);
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: "Could not fetch assignments" });
  }
};

// Get all assignments for Admin
const getAllAssignments = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
         a.*,
         COALESCE(
           json_agg(
             json_build_object(
               'id', g.id,
               'group_name', g.group_name
             )
           ) FILTER (WHERE g.id IS NOT NULL),
           '[]'
         ) AS assigned_groups
       FROM assignments a
       LEFT JOIN assigned_groups ag ON ag.assignment_id = a.id
       LEFT JOIN groups g ON g.id = ag.group_id
       GROUP BY a.id
       ORDER BY a.created_at DESC`
    );

    res.json(result.rows);
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: "Could not fetch all assignments" });
  }
};

// Update assignment
const updateAssignment = async (req, res) => {
  try {
    const { title, description, due_date, onedrive_link } = req.body;

    const result = await pool.query(
      `UPDATE assignments
       SET title = COALESCE($1, title),
           description = COALESCE($2, description),
           due_date = COALESCE($3, due_date),
           onedrive_link = COALESCE($4, onedrive_link)
       WHERE id = $5
       RETURNING *`,
      [title, description, due_date, onedrive_link, req.params.id]
    );

    if (!result.rows.length) {
      return res.status(404).json({ message: "Assignment not found" });
    }

    res.json({
      message: "Assignment updated successfully",
      assignment: result.rows[0]
    });
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: "Could not update assignment" });
  }
};

// Delete assignment
const deleteAssignment = async (req, res) => {
  try {
    const result = await pool.query(
      "DELETE FROM assignments WHERE id = $1 RETURNING id",
      [req.params.id]
    );

    if (!result.rows.length) {
      return res.status(404).json({ message: "Assignment not found" });
    }

    res.json({ message: "Assignment deleted successfully" });
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: "Could not delete assignment" });
  }
};

module.exports = {
  createAssignment,
  getAssignments,
  getAllAssignments,
  updateAssignment,
  deleteAssignment
};
