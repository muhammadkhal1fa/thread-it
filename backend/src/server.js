import 'dotenv/config';
import express from 'express';
import communityRoutes from './communities/community.routes.js';

const app = express();
app.use(express.json());

app.use('/communities', communityRoutes);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});