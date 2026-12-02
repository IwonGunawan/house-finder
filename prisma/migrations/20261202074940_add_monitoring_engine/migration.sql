-- CreateTable
CREATE TABLE "ListingObservation" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "listingId" TEXT NOT NULL,
    "origin" TEXT NOT NULL,
    "result" TEXT,
    "observedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ListingObservation_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ListingPriceHistory" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "listingId" TEXT NOT NULL,
    "price" INTEGER,
    "rentPeriod" TEXT,
    "changeType" TEXT NOT NULL,
    "previousPrice" INTEGER,
    "previousRentPeriod" TEXT,
    "observedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ListingPriceHistory_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "listingId" TEXT,
    "relatedListingId" TEXT,
    "readAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Notification_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Notification_relatedListingId_fkey" FOREIGN KEY ("relatedListingId") REFERENCES "Listing" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "MonitoringRun" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "trigger" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "startedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" DATETIME,
    "listingsChecked" INTEGER NOT NULL DEFAULT 0,
    "newlyDiscovered" INTEGER NOT NULL DEFAULT 0,
    "notificationsCreated" INTEGER NOT NULL DEFAULT 0,
    "errors" JSONB NOT NULL DEFAULT []
);

-- CreateIndex
CREATE INDEX "ListingObservation_listingId_observedAt_idx" ON "ListingObservation"("listingId", "observedAt");

-- CreateIndex
CREATE INDEX "ListingPriceHistory_listingId_observedAt_idx" ON "ListingPriceHistory"("listingId", "observedAt");

-- CreateIndex
CREATE INDEX "Notification_createdAt_idx" ON "Notification"("createdAt");

-- CreateIndex
CREATE INDEX "Notification_readAt_idx" ON "Notification"("readAt");

-- CreateIndex
CREATE INDEX "Notification_listingId_type_idx" ON "Notification"("listingId", "type");

-- CreateIndex
CREATE INDEX "Notification_relatedListingId_idx" ON "Notification"("relatedListingId");

-- CreateIndex
CREATE INDEX "MonitoringRun_startedAt_idx" ON "MonitoringRun"("startedAt");

-- Backfill: listings saved before Phase 3 with a known price get an INITIAL
-- history row, so the timeline starts at the first recorded price.
INSERT INTO "ListingPriceHistory" ("id", "listingId", "price", "rentPeriod", "changeType", "previousPrice", "previousRentPeriod", "observedAt")
SELECT lower(hex(randomblob(12))), "id", "price", "rentPeriod", 'INITIAL', NULL, NULL, "createdAt"
FROM "Listing"
WHERE "price" IS NOT NULL;
