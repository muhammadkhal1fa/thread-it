require('dotenv').config();
const express = require('express');
const communityRoutes = require('./communities/community.routes');

const app = express();
app.use(express.json());

app.use('/communities', communityRoutes);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});