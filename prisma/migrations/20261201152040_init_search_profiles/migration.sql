-- CreateTable
CREATE TABLE "Source" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "integrationStatus" TEXT NOT NULL DEFAULT 'PENDING_REVIEW',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "SearchProfile" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "locationName" TEXT NOT NULL,
    "latitude" REAL,
    "longitude" REAL,
    "radiusKm" REAL,
    "priceMin" INTEGER,
    "priceMax" INTEGER,
    "rentPeriod" TEXT NOT NULL DEFAULT 'MONTHLY',
    "bedroomsMin" INTEGER,
    "bathroomsMin" INTEGER,
    "landAreaMin" INTEGER,
    "buildingAreaMin" INTEGER,
    "furnished" BOOLEAN,
    "includeKeywords" JSONB NOT NULL DEFAULT [],
    "excludeKeywords" JSONB NOT NULL DEFAULT [],
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "SearchProfileSource" (
    "searchProfileId" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY ("searchProfileId", "sourceId"),
    CONSTRAINT "SearchProfileSource_searchProfileId_fkey" FOREIGN KEY ("searchProfileId") REFERENCES "SearchProfile" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "SearchProfileSource_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "Source" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "Source_code_key" ON "Source"("code");

-- CreateIndex
CREATE INDEX "SearchProfile_isActive_idx" ON "SearchProfile"("isActive");

-- CreateIndex
CREATE INDEX "SearchProfileSource_sourceId_idx" ON "SearchProfileSource"("sourceId");

-- Seed the source catalog. Status starts at PENDING_REVIEW: integration is
-- evaluated per platform in Phase 6 (see docs/source-compliance.md). Stable ids
-- keep references readable in the database.
INSERT INTO "Source" ("id", "code", "name", "integrationStatus", "createdAt", "updatedAt") VALUES
    ('src_rumah123', 'rumah123', 'Rumah123', 'PENDING_REVIEW', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('src_pinhome', 'pinhome', 'Pinhome', 'PENDING_REVIEW', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('src_olx', 'olx', 'OLX', 'PENDING_REVIEW', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('src_ninety-nine', 'ninety-nine', '99.co', 'PENDING_REVIEW', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('src_lamudi', 'lamudi', 'Lamudi', 'PENDING_REVIEW', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('src_rumah-com', 'rumah-com', 'Rumah.com', 'PENDING_REVIEW', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('src_dot-property', 'dot-property', 'Dot Property', 'PENDING_REVIEW', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
