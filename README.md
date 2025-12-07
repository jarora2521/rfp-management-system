# AI-Powered RFP Management System

Single-user web app that helps a procurement manager:

1. Create RFPs from natural language.
2. Manage vendors and send RFPs via email.
3. Capture vendor replies and parse them into structured proposals using AI.
4. Compare proposals and get an AI recommendation on which vendor to choose.

Built with:

- **Frontend:** React (Vite)
- **Backend:** Node.js, Express, Prisma
- **Database:** SQLite
- **Email:** Mailtrap SMTP sandbox
- **AI:** OpenAI (`gpt-4o-mini`)

---

## 1️⃣ What this app does (short overview)

1. **RFPs tab**  
   - Type what you want to buy in plain English.  
   - The backend calls OpenAI and turns it into a structured RFP (title, budget, delivery days, etc.).  
   - This RFP is stored in the database and shown in a list.

2. **Vendors & Email tab**  
   - Add vendors (name, email, phone, notes).  
   - Pick an RFP and a vendor and send them the RFP by email via Mailtrap.

3. **Proposals & AI tab**  
   - When a vendor replies, paste their email text into the app.  
   - AI parses prices, delivery time, warranty, and payment terms, and creates a Proposal row.  
   - Then you run an AI comparison across proposals for that RFP and get scores, pros/cons, and a recommended vendor.

The whole flow is **end-to-end** but intentionally kept **single-user** and simple.

---

## 2️⃣ Project structure

```txt
.
├─ backend/
│  ├─ server.js                 # Express app + route wiring
│  ├─ src/
│  │  ├─ prismaClient.js       # Prisma client
│  │  ├─ routes/
│  │  │  ├─ rfpRoutes.js       # RFP endpoints
│  │  │  ├─ vendorRoutes.js    # Vendor endpoints
│  │  │  └─ proposalRoutes.js  # Proposal endpoints
│  │  └─ services/
│  │     └─ aiService.js       # OpenAI calls and JSON parsing
│  ├─ prisma/
│  │  └─ schema.prisma         # Data models
│  └─ prisma.config.ts
└─ frontend/
   ├─ src/App.jsx              # Main React app with 3 tabs
   ├─ src/main.jsx
   └─ src/index.css
```

---

## 3️⃣ Setup & running locally

### 3.1 Prerequisites

1. Node.js v20+ (I used Node 22)
2. npm v9+
3. OpenAI API key
4. Mailtrap account (for a safe SMTP sandbox)
5. No manual DB setup needed – SQLite file is created by Prisma


### 3.2 Environment variables

1. In backend/ create two files:
backend/.env.example

```env
# OpenAI
OPENAI_API_KEY=your-openai-key-here

# Prisma / SQLite
DATABASE_URL="file:./dev.db"

# Mailtrap SMTP (Transactional sandbox)
SMTP_HOST=sandbox.smtp.mailtrap.io
SMTP_PORT=587
SMTP_USER=your-mailtrap-username
SMTP_PASS=your-mailtrap-password

# From address shown in emails
MAIL_FROM="rfp-bot@example.com"
```

2. Copy this to backend/.env and fill in real values.
Frontend currently does not need env vars.

### 3.3 Install & migrate

1. Backend

```bash
cd backend
npm install
npx prisma migrate dev --name init_db
npm run dev
```

- This installs dependencies.
- Creates dev.db (SQLite) with all tables.
- Starts backend on http://localhost:4000.


2. Frontend

```bash
cd frontend
npm install
npm run dev
```

- Starts frontend on http://localhost:5173.
- Open the app in the browser and keep backend + frontend terminals running.

### 3.4 Email (Mailtrap) details

- Log into Mailtrap.
- Use a Transactional sandbox.
- Copy these values into backend/.env: SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS
- When you send an RFP email from the app, it will appear in the sandbox inbox.

Note : Receiving emails – design choice:
To keep scope small, I simulate inbound email by letting the user paste the vendor email text into the app.
The AI parsing logic is the same as if the text came from an actual IMAP / webhook integration.

### 3.5 Seed data (quick manual steps)

1. Go to Tab 1 – RFPs and create an RFP using natural language.
2. Go to Tab 2 – Vendors & Email and add a couple of vendors.
3. Go to Tab 3 – Proposals & AI, select an RFP + vendor, and paste a sample email to create a proposal.
This is enough to run all parts of the demo.

---

## 4️⃣ Data model (Prisma)

### 4.1 Rfp

```prisma
model Rfp {
  id             String   @id @default(cuid())
  title          String
  description    String
  budget         Int?
  deliveryDays   Int?
  paymentTerms   String?
  warrantyMonths Int?
  status         String   @default("OPEN")
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt
  proposals      Proposal[]
}
```

### 4.2 Vendor

```prisma
model Vendor {
  id        String     @id @default(cuid())
  name      String
  email     String
  phone     String?
  notes     String?
  createdAt DateTime   @default(now())
  proposals Proposal[]
}
```

### 4.3 Proposal

```prisma
model Proposal {
  id              String   @id @default(cuid())
  rfpId           String
  vendorId        String
  totalPrice      Int?
  laptopUnitPrice Int?
  monitorUnitPrice Int?
  deliveryDays    Int?
  warrantyMonths  Int?
  paymentTerms    String?
  rawEmailText    String
  aiParsedJson    String?  // JSON string from AI
  createdAt       DateTime @default(now())

  rfp    Rfp    @relation(fields: [rfpId], references: [id])
  vendor Vendor @relation(fields: [vendorId], references: [id])
}
```

Relationships:
- One Rfp → many Proposals.
- One Vendor → many Proposals.
- Each Proposal belongs to one Rfp and one Vendor.

---

## 5️⃣ Main API endpoints

Base URL: http://localhost:4000

### 5.1 RFP endpoints

1. POST /api/rfps/from-text : Create an RFP from natural language using AI.

Request:

```json
{
  "text": "I need to procure laptops and monitors for our new office..."
}
```

Response:

```json
{
  "rfp": {
    "id": "cmisl01pd0000pyl4b73no4ny",
    "title": "Procurement of Laptops and Monitors",
    "description": "I need to procure laptops and monitors...",
    "budget": 50000,
    "deliveryDays": 30,
    "paymentTerms": "net 30",
    "warrantyMonths": 12,
    "status": "OPEN",
    "createdAt": "...",
    "updatedAt": "..."
  },
  "aiResult": {
    "title": "Procurement of Laptops and Monitors",
    "description": "...",
    "budget": 50000,
    "deliveryDays": 30,
    "paymentTerms": "net 30",
    "warrantyMonths": 12
  }
}
```


2. GET /api/rfps : List all RFPs.

```json
[
  {
    "id": "cmisl01pd0000pyl4b73no4ny",
    "title": "Procurement of Laptops and Monitors",
    "budget": 50000,
    "deliveryDays": 30,
    "paymentTerms": "net 30",
    "warrantyMonths": 12,
    "status": "OPEN",
    "createdAt": "...",
    "updatedAt": "..."
  }
]
```


3. GET /api/rfps/:id/comparison : Run AI comparison for all proposals of a given RFP.

```json
{
  "rfp": { "id": "cmisl01pd0000pyl4b73no4ny", "title": "..." },
  "proposals": [ /* proposals with vendor info */ ],
  "aiComparison": {
    "perVendor": [
      {
        "vendorId": "cmisk71170000giizlp9gxdlp",
        "vendorName": "Acme Supplies",
        "score": 70,
        "summary": "Acme Supplies offers a competitive total price...",
        "pros": ["..."],
        "cons": ["..."]
      }
    ],
    "recommendedVendorId": "cmisk71170000giizlp9gxdlp",
    "reason": "Acme Supplies provides a lower price and faster delivery...",
    "notes": "..."
  }
}
```


### 5.2 Vendor endpoints

1. POST /api/vendors : Create a vendor.

```json
{
  "name": "Acme Supplies",
  "email": "sales@acme.com",
  "phone": "+1-555-1234",
  "notes": "Fast responder, good laptops"
}
```

Response: the created vendor object.

2. GET /api/vendors : List all vendors.

### 5.3 Sending RFP emails

1. POST /api/rfps/:id/send-emails : Send the selected RFP to one or more vendors via Mailtrap SMTP.

```json
{
  "vendorIds": ["cmisk71170000giizlp9gxdlp"]
}
```

Response:

```json
{
  "rfpId": "cmisl01pd0000pyl4b73no4ny",
  "count": 1,
  "results": [
    {
      "vendorId": "cmisk71170000giizlp9gxdlp",
      "email": "sales@acme.com",
      "status": "sent"
    }
  ]
}
```


### 5.4 Proposals endpoints

1. POST /api/proposals/from-email : Create a proposal by parsing vendor email text with AI.

```json
{
  "rfpId": "cmisl01pd0000pyl4b73no4ny",
  "vendorId": "cmisk71170000giizlp9gxdlp",
  "rawEmailText": "Hi, we can provide 20 laptops for $1200 each..."
}
```

Response:

```json
{
  "proposal": {
    "id": "cmisl7cc2000185yq6d5npoi1",
    "rfpId": "cmisl01pd0000pyl4b73no4ny",
    "vendorId": "cmisk71170000giizlp9gxdlp",
    "totalPrice": 33000,
    "laptopUnitPrice": 1200,
    "monitorUnitPrice": 300,
    "deliveryDays": 25,
    "warrantyMonths": 24,
    "paymentTerms": "net 45",
    "rawEmailText": "Hi, we can provide 20 laptops...",
    "aiParsedJson": "{\"totalPrice\":33000,...}",
    "createdAt": "..."
  },
  "aiResult": {
    "totalPrice": 33000,
    "laptopUnitPrice": 1200,
    "monitorUnitPrice": 300,
    "deliveryDays": 25,
    "warrantyMonths": 24,
    "paymentTerms": "net 45"
  }
}
```

2. GET /api/proposals?rfpId=... : List proposals for a given RFP, including vendor info.

---

## 6️⃣ Design decisions & assumptions

### 6.1 Problem modelling

- Rfp is the main object and is reused for:

1. Email content
2. Proposal grouping
3. AI comparison context

- Vendor is a simple vendor master with contact info.
- Proposal captures both raw email text and structured fields extracted by AI.
- This follows the real process:
RFP → send to multiple vendors → get proposals → compare → award.


### 6.2 AI integration – how it is used

In backend/src/services/aiService.js:

1. extractRfpFromText(rawText)

- System prompt asks for a JSON object with title, description, budget, deliveryDays, paymentTerms, warrantyMonths.
- The model is forced to return only JSON.
- The backend parses it and saves a new Rfp.

2. extractProposalFromEmail(rawEmailText)

- Prompt explains that this is a vendor email replying to an RFP.
- Asks for JSON with totalPrice, laptopUnitPrice, monitorUnitPrice, deliveryDays, warrantyMonths, paymentTerms.
- Any missing field is set to null.
- The result is stored in both typed fields and aiParsedJson.

3. compareProposals(rfp, proposals)

- Sends a compact summary of the RFP and all proposals.
- Asks the model to: - Score each vendor from 0–100.
                     - List pros / cons for each.
                     - Pick a recommendedVendorId with a reason and notes.

- Again, the model is forced to return JSON only, and the backend validates it.


### 6.3 Assumptions

1. Inbound email is simulated by pasting email text into the app.

    - This keeps the scope manageable while still demonstrating AI parsing of unstructured responses.

    - A natural next step is connecting to IMAP / an email API and feeding messages into the same parsing function.

2. Domain model uses laptop/monitor prices because the assignment example talks about laptops and monitors.

    - In a real system these fields would be more generic.

3. Single user and no authentication, matching the assignment’s “single-user” requirement.

4. SQLite is used for simplicity; Prisma makes it easy to move to Postgres later.

---

## 7️⃣ AI tools I used while building

- **ChatGPT**  
  - I used it occasionally for small things like:
    - Generating some initial boilerplate (e.g. basic Express setup / React component shell).
    - Getting quick hints when I hit specific errors.
    - Polishing some wording for the README and demo explanation.
  - All core decisions, data modelling, route design, and debugging were done by me; ChatGPT was just a helper, not the main builder.

---

## 8️⃣ How to run the demo (quick checklist)

1. Start backend:

```bash
cd backend
npm run dev
```

2. Start frontend:

```bash
cd frontend
npm run dev
```

3. Open http://localhost:5173.
4. Keep Mailtrap sandbox open to show sent emails.
5. Follow this flow in the UI:
    - Tab 1 – RFPs: create an RFP from plain English.
    - Tab 2 – Vendors & Email: add vendors, pick RFP + vendor, send RFP email.
    - Tab 3 – Proposals & AI: paste vendor reply, create proposal via AI, then run AI comparison and show the recommendation.

---

## 9️⃣ Next steps (if I had more time)

- Add real email receiving via IMAP / webhook instead of manual paste.
- Generalize the proposal item parsing so it supports any item, not just laptops/monitors.
- Add authentication and multi-user support.
- Add UI improvements such as proposal editing and RFP versioning.

---