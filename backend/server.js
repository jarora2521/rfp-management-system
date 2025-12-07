require('dotenv').config();
const rfpRoutes = require('./src/routes/rfpRoutes');
const vendorRoutes = require('./src/routes/vendorRoutes.js');
const proposalRoutes = require('./src/routes/proposalRoutes.js');
const express = require('express');
const cors = require('cors');

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());

//Routes
app.use('/api/rfps', rfpRoutes);
app.use('/api/vendors', vendorRoutes);
app.use('/api/proposals', proposalRoutes);

// Basic route to test the server
app.get('/', (req, res) => {
  res.json({ message: 'Backend server is running!' });
});

// Start the server
const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});
