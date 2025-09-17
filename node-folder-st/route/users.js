const express = require("express");
const router = express.Router();

const pool = require("../config/mysql-connection");
const schemas = require("../model/user");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");

const { authenticateToken } = require("../middleware/auth");
const { authorizeAdmin } = require("../middleware/authorizeAdmin");

const { registerSchema, loginSchema, cashBookSchema } = schemas;

router.post('/api/user/register', async (req, res) => {
  let connection;
  const { error } = registerSchema.validate(req.body);

  if (error) {
    return res.json({ error: "invalid details." });
  }

  const { username, email, password, phoneNo } = req.body;

  try {

    connection = await pool.getConnection();
    const [check] = await connection.query(`
                SELECT *
                FROM user
                WHERE email = ?
            `, [email]);
    if (check.length > 0)
      return res.json({ error: "Email Already Exists." })

    const hashedPassword = await bcrypt.hash(password, 10);

    await connection.query(`
                    INSERT INTO user(username, email, password, phoneNo)
                    VALUES (?, ?, ?, ?)
                `, [username, email, hashedPassword, phoneNo]);
    res.json({ message: "Registration successful." });

  } catch (error) {
    console.log(error, "Registeration Failed.");
  } finally {
    if (connection) connection.release();
  }
})

router.post('/api/user/login', async (req, res) => {
  let connection;
  const { error } = loginSchema.validate(req.body);
  if (error) {
    return res.json({ error: "Invalid Email or Password." });
  }

  const { email, password } = req.body;

  try {
    connection = await pool.getConnection();

    const [check] = await connection.query(`
                SELECT *
                FROM user
                WHERE email = ?   
            `, [email]);

    if (check.length === 0) {
      return res.json({ error: "Email or Password Incorrect." });
    }

    const users = check[0];

    const validPassword = await bcrypt.compare(password, users.password);
    if (!validPassword) {
      return res.json({ error: "Email or Password Incorrect." });
    }

    const token = jwt.sign(
      { id: check[0].id, email: check[0].email, role: check[0].role },
      process.env.JWT_SECRET_KEY,
      { expiresIn: '8h' }
    );
    res.json({
      message: "Login Successful.",
      token
    });

  } catch (error) {
    console.log(error, "Login Failed.");
  } finally {
    if (connection) connection.release();
  }
})

router.get("/api/user", authenticateToken, async (req, res) => {
  let connection;
  try {
    connection = await pool.getConnection();

    const [rows] = await connection.query(
      "SELECT id, username, email, phoneNo FROM user WHERE id = ?",
      [req.user.id]
    );

    if (rows.length === 0) {
      return res.json({ message: "User not found" });
    }

    res.json({ user: rows[0] });
  } catch (err) {
    console.error("Error fetching user:", err);
    res.json({ message: "Internal server error" });
  } finally {
    if (connection) connection.release();
  }
});

router.put("/api/user", authenticateToken, async (req, res) => {
  let connection;
  try {
    const { username, email } = req.body;
    connection = await pool.getConnection();

    const [result] = await connection.query(
      "UPDATE user SET username = ?, password = ?, phoneNo = ? WHERE id = ?",
      [username, password, phoneNo, req.user.id]
    );

    if (result.affectedRows === 0) {
      return res.json({ message: "User not found" });
    }

    res.json({ message: "Your account updated successfully" });
  } catch (err) {
    console.error("Error updating self:", err);
    res.json({ message: "Internal server error" });
  } finally {
    if (connection) connection.release();
  }
});

router.delete("/api/user", authenticateToken, async (req, res) => {
  let connection;
  try {
    connection = await pool.getConnection();

    const [result] = await connection.query(
      "DELETE FROM user WHERE id = ?",
      [req.user.id]
    );

    if (result.affectedRows === 0) {
      return res.json({ message: "User not found" });
    }

    res.json({ message: "Your account deleted successfully" });
  } catch (err) {
    console.error("Error deleting self:", err);
    res.status(500).json({ message: "Internal server error" });
  } finally {
    if (connection) connection.release();
  }
});

router.get("/api/admin/users", authenticateToken, authorizeAdmin, async (req, res) => {
  let connection;
  try {
    connection = await pool.getConnection();
    const [rows] = await connection.query("SELECT id, username, email, role, phoneNo FROM user");
    res.json(rows);
  } catch (error) {
    console.error("Error fetching users:", error);
    res.json({ message: "Internal server error" });
  } finally {
    if (connection) connection.release();
  }
});

router.delete("/api/admin/users/:id", authenticateToken, authorizeAdmin, async (req, res) => {
  let connection;
  try {
    connection = await pool.getConnection();
    const [result] = await connection.query("DELETE FROM user WHERE id = ?", [req.params.id]);

    if (result.affectedRows === 0) {
      return res.json({ message: "User not found" });
    }

    res.json({ message: "User deleted successfully" });
  } catch (error) {
    console.error("Error deleting user:", error);
    res.json({ message: "Internal server error" });
  } finally {
    if (connection) connection.release();
  }
});

router.post("/api/cashbook", authenticateToken, async (req, res) => {
  const { error } = cashBookSchema.validate(req.body);
  if (error) {
    return res.json({ error: error.details[0].message });
  }

  const { amount, type, description } = req.body;

  let connection;
  try {
    connection = await pool.getConnection();
    await connection.query(
      `INSERT INTO cash_book (user_id, amount, type, description) VALUES (?, ?, ?, ?)`,
      [req.user.id, amount, type, description]
    );
    res.json({ message: "Cash book entry added." });
  } catch (err) {
    console.error("Error adding cash book entry:", err);
    res.json({ message: "Internal server error" });
  } finally {
    if (connection) connection.release();
  }
});

router.get("/api/cashbook", authenticateToken, async (req, res) => {
  let connection;
  try {
    connection = await pool.getConnection();

    const [rows] = await connection.query(
      `SELECT id, amount, type, description, created_at 
             FROM cash_book 
             WHERE user_id = ? 
             ORDER BY created_at DESC`,
      [req.user.id]
    );

    if (rows.length === 0) {
      return res.json({ message: "No transactions found." });
    }

    res.json({ transactions: rows });
  } catch (err) {
    console.error("Error fetching cash book:", err);
    res.json({ message: "Internal server error" });
  } finally {
    if (connection) connection.release();
  }
});

router.delete("/api/cashbook/:id", authenticateToken, async (req, res) => {
  let connection;
  try {
    connection = await pool.getConnection();

    const [result] = await connection.query(
      "DELETE FROM cash_book WHERE id = ? AND user_id = ?",
      [req.params.id, req.user.id]
    );

    if (result.affectedRows === 0) {
      return res.json({ message: "Transaction not found or not authorized." });
    }

    res.json({ message: "Transaction deleted successfully." });
  } catch (err) {
    console.error("Error deleting transaction:", err);
    res.json({ message: "Internal server error" });
  } finally {
    if (connection) connection.release();
  }
});

router.put("/api/cashbook/:id", authenticateToken, async (req, res) => {
  const { amount, type, description } = req.body;
  let connection;
  try {
    connection = await pool.getConnection();

    const [result] = await connection.query(
      "UPDATE cash_book SET amount = ?, type = ?, description = ? WHERE id = ? AND user_id = ?",
      [amount, type, description, req.params.id, req.user.id]
    );

    if (result.affectedRows === 0) {
      return res.json({ message: "Transaction not found or not authorized." });
    }

    res.json({ message: "Transaction updated successfully." });
  } catch (err) {
    console.error("Error updating transaction:", err);
    res.json({ message: "Internal server error" });
  } finally {
    if (connection) connection.release();
  }
});

module.exports = router;