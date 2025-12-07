const axios = require('axios');

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

// Helper: call OpenAI to turn natural language into structured RFP
async function extractRfpFromText(rawText) {
  if (!OPENAI_API_KEY) {
    throw new Error('OPENAI_API_KEY is not set in .env');
  }

  const prompt = `
You are an assistant that extracts structured procurement RFP data from natural language.

User text:
"""
${rawText}
"""

Return a JSON object with these keys:
- title: short title string
- description: full original text or cleaned-up description
- budget: number or null
- deliveryDays: integer number of days or null
- paymentTerms: string or null
- warrantyMonths: integer months or null

Only return valid JSON, no comments, no extra text.
`;

  const response = await axios.post(
    'https://api.openai.com/v1/chat/completions',
    {
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: 'You are a helpful assistant.' },
        { role: 'user', content: prompt }
      ],
      temperature: 0.2
    },
    {
      headers: {
        Authorization: `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json'
      }
    }
  );

  const content = response.data.choices[0].message.content.trim();

  let parsed;
  try {
    parsed = JSON.parse(content);
  } catch (e) {
    console.error('Failed to parse AI JSON (RFP):', content);
    throw new Error('AI did not return valid JSON for RFP');
  }

  return parsed;
}

// 👉 helper to extract proposal info from vendor email
async function extractProposalFromEmail(rawEmailText) {
  if (!OPENAI_API_KEY) {
    throw new Error('OPENAI_API_KEY is not set in .env');
  }

  const prompt = `
You are an assistant that extracts structured proposal data from a vendor email replying to an RFP.

Vendor email:
"""
${rawEmailText}
"""

Return a JSON object with these keys:
- totalPrice: number or null (total quoted price if mentioned)
- laptopUnitPrice: number or null (if email mentions price per laptop)
- monitorUnitPrice: number or null (if email mentions price per monitor)
- deliveryDays: integer number of days until delivery or null
- warrantyMonths: integer months of warranty or null
- paymentTerms: string or null (e.g. "net 30")

If something is not mentioned, set it to null.

Only return valid JSON, no comments, no extra text.
`;

  const response = await axios.post(
    'https://api.openai.com/v1/chat/completions',
    {
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: 'You are a helpful assistant.' },
        { role: 'user', content: prompt }
      ],
      temperature: 0.1
    },
    {
      headers: {
        Authorization: `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json'
      }
    }
  );

  const content = response.data.choices[0].message.content.trim();

  let parsed;
  try {
    parsed = JSON.parse(content);
  } catch (e) {
    console.error('Failed to parse AI JSON (Proposal):', content);
    throw new Error('AI did not return valid JSON for Proposal');
  }

  return parsed;
}

async function compareProposals(rfp, proposals) {
  if (!OPENAI_API_KEY) {
    throw new Error('OPENAI_API_KEY is not set in .env');
  }

  // Prepare a simple summary object to send to AI
  const rfpSummary = {
    title: rfp.title,
    description: rfp.description,
    budget: rfp.budget,
    deliveryDays: rfp.deliveryDays,
    paymentTerms: rfp.paymentTerms,
    warrantyMonths: rfp.warrantyMonths,
  };

  const proposalSummaries = proposals.map((p) => ({
    proposalId: p.id,
    vendorId: p.vendor.id,
    vendorName: p.vendor.name,
    totalPrice: p.totalPrice,
    laptopUnitPrice: p.laptopUnitPrice,
    monitorUnitPrice: p.monitorUnitPrice,
    deliveryDays: p.deliveryDays,
    warrantyMonths: p.warrantyMonths,
    paymentTerms: p.paymentTerms,
  }));

  const prompt = `
You are helping a procurement manager compare vendor proposals for an RFP.

RFP (what we want to buy):
${JSON.stringify(rfpSummary, null, 2)}

Proposals from vendors:
${JSON.stringify(proposalSummaries, null, 2)}

Please analyze the proposals and return a JSON object with:
- "perVendor": an array where each item has:
  - vendorId
  - vendorName
  - score: number between 0 and 100 (higher is better)
  - summary: short text summarizing this proposal
  - pros: array of strings
  - cons: array of strings
- "recommendedVendorId": the vendorId you recommend
- "reason": short explanation why you recommend this vendor
- "notes": any additional comments or trade-offs

Consider:
- staying within or under the budget,
- lower total price is better (if all else similar),
- faster delivery is better (lower days),
- longer warranty is better,
- more favorable payment terms are better (e.g. net 45 is better than net 15 for the buyer).

Only return valid JSON. No extra text.
`;

  const response = await axios.post(
    'https://api.openai.com/v1/chat/completions',
    {
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: 'You are a helpful procurement assistant.' },
        { role: 'user', content: prompt }
      ],
      temperature: 0.2
    },
    {
      headers: {
        Authorization: `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json'
      }
    }
  );

  let content = response.data.choices[0].message.content.trim();

  // 🔧 Fix: strip ```json fences if present
  if (content.startsWith('```')) {
    const firstNewline = content.indexOf('\n');
    const lastFence = content.lastIndexOf('```');

    if (firstNewline !== -1 && lastFence !== -1) {
      content = content.slice(firstNewline + 1, lastFence).trim();
    }
  }

  let parsed;
  try {
    parsed = JSON.parse(content);
  } catch (e) {
    console.error('Failed to parse AI JSON (Comparison):', content);
    throw new Error('AI did not return valid JSON for comparison');
  }

  return parsed;
}

module.exports = {
  extractRfpFromText,
  extractProposalFromEmail,
  compareProposals,
};
