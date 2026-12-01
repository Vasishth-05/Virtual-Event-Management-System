
const express = require('express');
const authRoutes = require('./routes/authRoutes')

const app = express();

app.use(express.json());

app.get('/', (req, res) => {
    res.send('Virtual Event Management API is running!');
});

app.use('/', authRoutes);

module.exports = app;
