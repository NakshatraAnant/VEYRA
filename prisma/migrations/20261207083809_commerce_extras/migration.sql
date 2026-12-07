-- AlterTable
ALTER TABLE "Country" ADD COLUMN     "exportDocsNote" TEXT;

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "tradeAccountId" TEXT;

-- AlterTable
ALTER TABLE "Shipment" ADD COLUMN     "exportDocsRef" TEXT;

-- CreateIndex
CREATE INDEX "Order_tradeAccountId_idx" ON "Order"("tradeAccountId");

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_tradeAccountId_fkey" FOREIGN KEY ("tradeAccountId") REFERENCES "TradeAccount"("id") ON DELETE SET NULL ON UPDATE CASCADE;
