const express = require('express');
const prisma = require('../prismaClient');

const router = express.Router();

// Create a new vendor
router.post('/', async (req, res) => {
  try {
    const { name, email, phone, notes } = req.body;

    if (!name || !email) {
      return res.status(400).json({ error: 'name and email are required' });
    }

    const vendor = await prisma.vendor.create({
      data: {
        name,
        email,
        phone: phone ?? null,
        notes: notes ?? null,
      },
    });

    res.status(201).json(vendor);
  } catch (err) {
    console.error('Error creating vendor:', err);

    // Handle unique email error in a simple way
    if (err.code === 'P2002') {
      return res.status(400).json({ error: 'A vendor with this email already exists' });
    }

    res.status(500).json({ error: 'Failed to create vendor' });
  }
});

// Get all vendors
router.get('/', async (req, res) => {
  try {
    const vendors = await prisma.vendor.findMany({
      orderBy: { createdAt: 'desc' },
    });
    res.json(vendors);
  } catch (err) {
    console.error('Error fetching vendors:', err);
    res.status(500).json({ error: 'Failed to fetch vendors' });
  }
});

module.exports = router;
