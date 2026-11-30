-- AlterEnum
ALTER TYPE "InventoryMovementType" ADD VALUE 'SALE';
ALTER TYPE "InventoryMovementType" ADD VALUE 'PURCHASE';
ALTER TYPE "InventoryMovementType" ADD VALUE 'RETURN';

-- CreateIndex
CREATE INDEX "Product_isActive_idx" ON "Product"("isActive");

-- CreateIndex
CREATE INDEX "Product_categoryId_idx" ON "Product"("categoryId");
