const express = require('express');
const prisma = require('../prismaClient');

const router = express.Router();

const { extractProposalFromEmail } = require('../services/aiService');

// Create a Proposal from raw vendor email using AI
router.post('/from-email', async (req, res) => {
  try {
    const { rfpId, vendorId, rawEmailText } = req.body;

    if (!rfpId || !vendorId || !rawEmailText) {
      return res.status(400).json({
        error: 'rfpId, vendorId and rawEmailText are required'
      });
    }

    // Ask AI to extract structured proposal info
    const aiResult = await extractProposalFromEmail(rawEmailText);

    const {
      totalPrice,
      laptopUnitPrice,
      monitorUnitPrice,
      deliveryDays,
      warrantyMonths,
      paymentTerms,
    } = aiResult;

    // Save proposal in DB
    const proposal = await prisma.proposal.create({
      data: {
        rfpId,
        vendorId,
        totalPrice: totalPrice ?? null,
        laptopUnitPrice: laptopUnitPrice ?? null,
        monitorUnitPrice: monitorUnitPrice ?? null,
        deliveryDays: deliveryDays ?? null,
        warrantyMonths: warrantyMonths ?? null,
        paymentTerms: paymentTerms ?? null,
        rawEmailText,
        aiParsedJson: JSON.stringify(aiResult),
      },
      include: {
        vendor: true,
        rfp: true,
      },
    });

    res.status(201).json({
      proposal,
      aiResult,
    });
  } catch (err) {
    console.error('Error creating proposal from email:', err);
    res.status(500).json({ error: 'Failed to create proposal from email' });
  }
});


/**
 * Create a Proposal (later this will be triggered by AI + Email)
 */
router.post('/', async (req, res) => {
  try {
    const {
      rfpId,
      vendorId,
      totalPrice,
      laptopUnitPrice,
      monitorUnitPrice,
      deliveryDays,
      warrantyMonths,
      paymentTerms,
      rawEmailText,
      aiParsedJson
    } = req.body;

    if (!rfpId || !vendorId || !rawEmailText) {
      return res.status(400).json({
        error: 'rfpId, vendorId and rawEmailText are required'
      });
    }

    const proposal = await prisma.proposal.create({
      data: {
        rfpId,
        vendorId,
        totalPrice: totalPrice ?? null,
        laptopUnitPrice: laptopUnitPrice ?? null,
        monitorUnitPrice: monitorUnitPrice ?? null,
        deliveryDays: deliveryDays ?? null,
        warrantyMonths: warrantyMonths ?? null,
        paymentTerms: paymentTerms ?? null,
        rawEmailText,
        aiParsedJson: aiParsedJson ?? null
      }
    });

    res.status(201).json(proposal);

  } catch (err) {
    console.error('Error creating proposal:', err);
    res.status(500).json({ error: 'Failed to create proposal' });
  }
});

/**
 * List proposals for an RFP
 * GET /api/proposals?rfpId=xxxx
 */
router.get('/', async (req, res) => {
  try {
    const { rfpId } = req.query;

    if (!rfpId) {
      return res.status(400).json({ error: 'rfpId is required' });
    }

    const proposals = await prisma.proposal.findMany({
      where: { rfpId },
      include: { vendor: true } // helpful for comparison later
    });

    res.json(proposals);

  } catch (err) {
    console.error('Error fetching proposals:', err);
    res.status(500).json({ error: 'Failed to fetch proposals' });
  }
});

module.exports = router;
