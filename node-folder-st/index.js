const express = require('express');
const dotenv = require('dotenv');
const pool = require('./config/mysql-connection');
const userRoutes = require('./route/users');
const cors = require('cors');

dotenv.config();

const app = express();

app.use(cors());
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(userRoutes);

async function testDBConnection() {
    try {
        const connection = await pool.getConnection();
        console.log('Database connected successfully!');
        connection.release();
    } catch (err) {
        console.error('Database connection failed:', err);
    }
}

testDBConnection();

const port = process.env.PORT || 3000;
app.listen(port, () => {
    console.log("Server Started on port " + port);
});