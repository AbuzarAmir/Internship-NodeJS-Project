import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

const Home = () => {
  const [form, setForm] = useState({
    amount: "",
    type: "debit",
    description: ""
  });
  const [transactions, setTransactions] = useState([]);
  const [message, setMessage] = useState("");
  const [editId, setEditId] = useState(null); // track editing

  const navigate = useNavigate();

  useEffect(() => {
    fetchTransactions();
  }, []);

  const fetchTransactions = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/cashbook", {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      const data = await res.json();
      if (data.transactions) {
        setTransactions(data.transactions);
      } else {
        setMessage(data.message || "No transactions found.");
      }
    } catch (err) {
      console.error("Error fetching transactions:", err);
      setMessage("Something went wrong while fetching transactions.");
    }
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      let url = "http://localhost:8000/api/cashbook";
      let method = "POST";

      if (editId) {
        url = `http://localhost:8000/api/cashbook/${editId}`;
        method = "PUT";
      }

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify(form),
      });

      const data = await res.json();
      if (data.error) {
        setMessage(data.error);
      } else {
        setMessage(data.message);
        setForm({ amount: "", type: "debit", description: "" });
        setEditId(null); // reset editing
        fetchTransactions();
      }
    } catch (err) {
      console.error("Error saving transaction:", err);
      setMessage("Something went wrong.");
    }
  };

  const handleDelete = async (id) => {
    try {
      const res = await fetch(`http://localhost:8000/api/cashbook/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });
      const data = await res.json();
      setMessage(data.message);
      fetchTransactions();
    } catch (err) {
      console.error("Error deleting transaction:", err);
      setMessage("Something went wrong.");
    }
  };

  const handleEdit = (transaction) => {
    setEditId(transaction.id);
    setForm({
      amount: transaction.amount,
      type: transaction.type,
      description: transaction.description,
    });
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  return (
    <div style={{ maxWidth: "600px", margin: "auto", marginTop: "30px" }}>
      <h2>Welcome</h2>
      <button onClick={handleLogout} style={{ marginBottom: "20px" }}>
        Logout
      </button>

      <form onSubmit={handleSubmit}>
        <div>
          <label>Amount: </label>
          <input
            type="number"
            name="amount"
            value={form.amount}
            onChange={handleChange}
            required
          />
        </div>

        <div>
          <label>Type: </label>
          <select name="type" value={form.type} onChange={handleChange}>
            <option value="debit">Debit</option>
            <option value="credit">Credit</option>
          </select>
        </div>

        <div>
          <label>Description: </label>
          <input
            type="text"
            name="description"
            value={form.description}
            onChange={handleChange}
          />
        </div>

        <button type="submit" style={{ marginTop: "10px" }}>
          {editId ? "Update Entry" : "Add Entry"}
        </button>
        {editId && (
          <button
            type="button"
            onClick={() => {
              setEditId(null);
              setForm({ amount: "", type: "debit", description: "" });
            }}
            style={{ marginLeft: "10px" }}
          >
            Cancel
          </button>
        )}
      </form>

      {message && <p>{message}</p>}

      <h3 style={{ marginTop: "30px" }}>Transaction History</h3>
      {transactions.length > 0 ? (
        <table border="1" width="100%" cellPadding="5">
          <thead>
            <tr>
              <th>ID</th>
              <th>Amount</th>
              <th>Type</th>
              <th>Description</th>
              <th>Date</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {transactions.map((t) => (
              <tr key={t.id}>
                <td>{t.id}</td>
                <td>{t.amount}</td>
                <td>{t.type}</td>
                <td>{t.description}</td>
                <td>{new Date(t.created_at).toLocaleString()}</td>
                <td>
                  <button onClick={() => handleEdit(t)}>Edit</button>
                  <button
                    onClick={() => handleDelete(t.id)}
                    style={{ marginLeft: "5px" }}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p>No transactions yet.</p>
      )}
    </div>
  );
};

export default Home;
