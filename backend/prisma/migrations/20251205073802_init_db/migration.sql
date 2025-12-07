-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Proposal" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "rfpId" TEXT NOT NULL,
    "vendorId" TEXT NOT NULL,
    "totalPrice" REAL,
    "laptopUnitPrice" REAL,
    "monitorUnitPrice" REAL,
    "deliveryDays" INTEGER,
    "warrantyMonths" INTEGER,
    "paymentTerms" TEXT,
    "rawEmailText" TEXT NOT NULL,
    "aiParsedJson" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Proposal_rfpId_fkey" FOREIGN KEY ("rfpId") REFERENCES "Rfp" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Proposal_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES "Vendor" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Proposal" ("aiParsedJson", "createdAt", "deliveryDays", "id", "laptopUnitPrice", "monitorUnitPrice", "paymentTerms", "rawEmailText", "rfpId", "totalPrice", "vendorId", "warrantyMonths") SELECT "aiParsedJson", "createdAt", "deliveryDays", "id", "laptopUnitPrice", "monitorUnitPrice", "paymentTerms", "rawEmailText", "rfpId", "totalPrice", "vendorId", "warrantyMonths" FROM "Proposal";
DROP TABLE "Proposal";
ALTER TABLE "new_Proposal" RENAME TO "Proposal";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
