const pool = require("../config/db");

// Create group
const createGroup = async (req, res) => {
  const client = await pool.connect();

  try {
    const { group_name, member_emails = [] } = req.body;

    if (!group_name?.trim()) {
      return res.status(400).json({ message: "Group name is required." });
    }

    if (!Array.isArray(member_emails) || member_emails.length > 4) {
      return res.status(400).json({
        message: "Maximum 5 members including you are allowed."
      });
    }

    const emails = member_emails.map(email =>
      String(email).trim().toLowerCase()
    );

    if (emails.some(email => !email) ||
        new Set(emails).size !== emails.length) {
      return res.status(400).json({
        message: "Invalid or duplicate emails."
      });
    }

    await client.query("BEGIN");

    const creator = await client.query(
      "SELECT id, email FROM users WHERE id = $1 AND role = 'student'",
      [req.user.id]
    );

    if (!creator.rows.length) {
      throw new Error("Student account not found.");
    }

    if (emails.includes(creator.rows[0].email.toLowerCase())) {
      throw new Error("Your email is already included automatically.");
    }

    const groupResult = await client.query(
      `INSERT INTO groups (group_name, created_by)
       VALUES ($1, $2) RETURNING *`,
      [group_name.trim(), req.user.id]
    );

    const group = groupResult.rows[0];

    await client.query(
      `INSERT INTO group_members (group_id, user_id)
       VALUES ($1, $2)`,
      [group.id, req.user.id]
    );

    if (emails.length > 0) {
      const students = await client.query(
        `SELECT id, email FROM users
         WHERE LOWER(email) = ANY($1::text[])
         AND role = 'student'`,
        [emails]
      );

      if (students.rows.length !== emails.length) {
        throw new Error("One or more student emails are not registered.");
      }

      for (const student of students.rows) {
        await client.query(
          `INSERT INTO group_members (group_id, user_id)
           VALUES ($1, $2)`,
          [group.id, student.id]
        );
      }
    }

    await client.query("COMMIT");

    res.status(201).json({
      message: "Group created successfully!",
      group
    });

  } catch (error) {
    await client.query("ROLLBACK");
    res.status(400).json({ message: error.message });
  } finally {
    client.release();
  }
};

// Add member using email (Maximum 5 members including creator)
const addMember = async (req, res) => {
  const client = await pool.connect();

  try {
    const { email } = req.body;
    const groupId = req.params.groupId;

    if (!email || !email.trim()) {
      return res.status(400).json({ message: "Email is required" });
    }

    await client.query("BEGIN");

    // Lock group row to prevent simultaneous requests exceeding limit
    const group = await client.query(
      `SELECT id FROM groups
       WHERE id = $1 AND created_by = $2
       FOR UPDATE`,
      [groupId, req.user.id]
    );

    if (!group.rows.length) {
      await client.query("ROLLBACK");
      return res.status(403).json({
        message: "You cannot manage this group",
      });
    }

    const user = await client.query(
      "SELECT id FROM users WHERE email = $1 AND role = 'student'",
      [email.toLowerCase().trim()]
    );

    if (!user.rows.length) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Student not found" });
    }

    // Check if student is already a member
    const existingMember = await client.query(
      `SELECT id FROM group_members
       WHERE group_id = $1 AND user_id = $2`,
      [groupId, user.rows[0].id]
    );

    if (existingMember.rows.length) {
      await client.query("ROLLBACK");
      return res.status(409).json({
        message: "This student is already a group member",
      });
    }

    // Check current group member count
    const countResult = await client.query(
      `SELECT COUNT(*)::int AS total
       FROM group_members
       WHERE group_id = $1`,
      [groupId]
    );

    if (countResult.rows[0].total >= 5) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        message: "Group is full. Maximum 5 members are allowed.",
      });
    }

    await client.query(
      `INSERT INTO group_members (group_id, user_id)
       VALUES ($1, $2)`,
      [groupId, user.rows[0].id]
    );

    await client.query("COMMIT");

    res.json({ message: "Member added successfully" });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error(error.message);
    res.status(500).json({ message: "Could not add member" });
  } finally {
    client.release();
  }
};

// Get student's groups
const getMyGroups = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT g.id, g.group_name, g.created_by, g.created_at,
              COUNT(gm.user_id)::int AS member_count
       FROM groups g
       JOIN group_members gm ON gm.group_id = g.id
       WHERE g.id IN (
         SELECT group_id FROM group_members WHERE user_id = $1
       )
       GROUP BY g.id
       ORDER BY g.created_at DESC`,
      [req.user.id]
    );

    res.json(result.rows);
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: "Could not fetch groups" });
  }
};

// Get all groups (Admin)
const getAllGroups = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT g.id, g.group_name, g.created_at,
              u.name AS created_by_name,
              COUNT(DISTINCT gm.user_id)::int AS member_count
       FROM groups g
       LEFT JOIN users u ON u.id = g.created_by
       LEFT JOIN group_members gm ON gm.group_id = g.id
       GROUP BY g.id, u.name
       ORDER BY g.created_at DESC`
    );

    res.json(result.rows);
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: "Could not fetch all groups" });
  }
};

// Group progress
const getGroupProgress = async (req, res) => {
  try {
    const { groupId } = req.params;

    const result = await pool.query(
      `SELECT
        g.id,
        g.group_name,
        COUNT(DISTINCT ag.id)::int AS total_assignments,
        COUNT(DISTINCT s.id)::int AS submitted_assignments
       FROM groups g
       INNER JOIN group_members gm ON gm.group_id = g.id
       LEFT JOIN assigned_groups ag ON ag.group_id = g.id
       LEFT JOIN submissions s
         ON s.group_id = ag.group_id
         AND s.assignment_id = ag.assignment_id
         AND s.status = 'submitted'
       WHERE g.id = $1 AND gm.user_id = $2
       GROUP BY g.id, g.group_name`,
      [groupId, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Group not found or you are not a member",
      });
    }

    const group = result.rows[0];
    const total = group.total_assignments;
    const submitted = group.submitted_assignments;

    res.json({
      ...group,
      pending_assignments: total - submitted,
      progress_percentage:
        total === 0 ? 0 : Math.round((submitted / total) * 100),
    });
  } catch (error) {
    console.error("Group progress error:", error);
    res.status(500).json({ message: "Failed to fetch group progress" });
  }
};

// Delete Group
const deleteGroup = async (req, res) => {
  const client = await pool.connect();

  try {
    const { groupId } = req.params;

    await client.query("BEGIN");

    const result = await client.query(
      "SELECT * FROM groups WHERE id = $1",
      [groupId]
    );

    if (result.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Group not found" });
    }

    const group = result.rows[0];

    if (
      req.user.role !== "admin" &&
      Number(group.created_by) !== Number(req.user.id)
    ) {
      await client.query("ROLLBACK");
      return res.status(403).json({
        message: "You can delete only your own group",
      });
    }

    await client.query(
      "DELETE FROM submissions WHERE group_id = $1",
      [groupId]
    );

    await client.query(
      "DELETE FROM assigned_groups WHERE group_id = $1",
      [groupId]
    );

    await client.query(
      "DELETE FROM group_members WHERE group_id = $1",
      [groupId]
    );

    await client.query(
      "DELETE FROM groups WHERE id = $1",
      [groupId]
    );

    await client.query("COMMIT");

    res.json({ message: "Group deleted successfully" });

  } catch (error) {
    await client.query("ROLLBACK");
    console.error(error.message);
    res.status(500).json({ message: "Could not delete group" });
  } finally {
    client.release();
  }
};

module.exports = {
  createGroup,
  addMember,
  getMyGroups,
  getAllGroups,
  getGroupProgress,
  deleteGroup,
};
