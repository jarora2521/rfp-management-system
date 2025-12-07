const express = require('express');
const prisma = require('../prismaClient');
const { extractRfpFromText, compareProposals } = require('../services/aiService');
const { sendRfpEmailToVendor } = require('../services/emailService');

const router = express.Router();

// AI comparison for a given RFP: which vendor to choose and why
router.get('/:id/comparison', async (req, res) => {
  try {
    const rfpId = req.params.id;

    // Fetch the RFP
    const rfp = await prisma.rfp.findUnique({
      where: { id: rfpId },
    });

    if (!rfp) {
      return res.status(404).json({ error: 'RFP not found' });
    }

    // Fetch proposals with vendor info
    const proposals = await prisma.proposal.findMany({
      where: { rfpId },
      include: {
        vendor: true,
      },
    });

    if (proposals.length === 0) {
      return res.status(400).json({ error: 'No proposals found for this RFP' });
    }

    // Ask AI to compare them
    const aiResult = await compareProposals(rfp, proposals);

    res.json({
      rfp,
      proposals,
      aiComparison: aiResult,
    });
  } catch (err) {
    console.error('Error comparing proposals for RFP:', err);
    res.status(500).json({ error: 'Failed to compare proposals for this RFP' });
  }
});


// Create an RFP from natural language text using AI
router.post('/from-text', async (req, res) => {
  try {
    const { text } = req.body;

    if (!text) {
      return res.status(400).json({ error: 'text is required' });
    }

    // Ask AI to extract structured data
    const aiResult = await extractRfpFromText(text);

    const {
      title,
      description,
      budget,
      deliveryDays,
      paymentTerms,
      warrantyMonths,
    } = aiResult;

    if (!title || !description) {
      return res.status(500).json({
        error: 'AI did not return a valid title/description',
        aiResult,
      });
    }

    // Save RFP in DB
    const rfp = await prisma.rfp.create({
      data: {
        title,
        description,
        budget: budget ?? null,
        deliveryDays: deliveryDays ?? null,
        paymentTerms: paymentTerms ?? null,
        warrantyMonths: warrantyMonths ?? null,
      },
    });

    res.status(201).json({
      rfp,
      aiResult,
    });
  } catch (err) {
    console.error('Error creating RFP from text:', err);
    res.status(500).json({ error: 'Failed to create RFP from text' });
  }
});


// Create a new RFP (for now, structured data from body)
router.post('/', async (req, res) => {
  try {
    const {
      title,
      description,
      budget,
      deliveryDays,
      paymentTerms,
      warrantyMonths,
    } = req.body;

    if (!title || !description) {
      return res.status(400).json({ error: 'title and description are required' });
    }

    const rfp = await prisma.rfp.create({
      data: {
        title,
        description,
        budget: budget ?? null,
        deliveryDays: deliveryDays ?? null,
        paymentTerms: paymentTerms ?? null,
        warrantyMonths: warrantyMonths ?? null,
      },
    });

    res.status(201).json(rfp);
  } catch (err) {
    console.error('Error creating RFP:', err);
    res.status(500).json({ error: 'Failed to create RFP' });
  }
});

// Get all RFPs
router.get('/', async (req, res) => {
  try {
    const rfps = await prisma.rfp.findMany({
      orderBy: { createdAt: 'desc' },
    });
    res.json(rfps);
  } catch (err) {
    console.error('Error fetching RFPs:', err);
    res.status(500).json({ error: 'Failed to fetch RFPs' });
  }
});

// Send RFP details to a list of vendors via email
router.post('/:id/send-emails', async (req, res) => {
  try {
    const rfpId = req.params.id;
    const { vendorIds } = req.body;

    if (!vendorIds || !Array.isArray(vendorIds) || vendorIds.length === 0) {
      return res.status(400).json({ error: 'vendorIds (non-empty array) is required' });
    }

    // 1) Get RFP
    const rfp = await prisma.rfp.findUnique({
      where: { id: rfpId },
    });

    if (!rfp) {
      return res.status(404).json({ error: 'RFP not found' });
    }

    // 2) Get vendors
    const vendors = await prisma.vendor.findMany({
      where: {
        id: {
          in: vendorIds,
        },
      },
    });

    if (vendors.length === 0) {
      return res.status(400).json({ error: 'No vendors found for given vendorIds' });
    }

    // 3) Send emails one by one
    const results = [];

    for (const v of vendors) {
      try {
        await sendRfpEmailToVendor({
          vendorEmail: v.email,
          vendorName: v.name,
          rfp,
        });

        results.push({
          vendorId: v.id,
          email: v.email,
          status: 'sent',
        });
      } catch (err) {
        console.error('Failed to send email to vendor', v.id, err);
        results.push({
          vendorId: v.id,
          email: v.email,
          status: 'failed',
          error: err.message,
        });
      }
    }

    return res.json({
      rfpId,
      count: results.length,
      results,
    });
  } catch (err) {
    console.error('Error sending RFP emails:', err);
    res.status(500).json({ error: 'Failed to send RFP emails' });
  }
});


module.exports = router;
