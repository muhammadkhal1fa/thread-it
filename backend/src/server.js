require('dotenv').config({ path: '../.env' });
const express = require('express');
const authRoutes = require('./auth');

const app = express();
app.use(express.json());

app.use('/auth', authRoutes);

const port = 4000;
app.listen(port, () => console.log(`server running on port ${port}`));
