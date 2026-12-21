-- AlterTable
ALTER TABLE "Wallpaper" ADD COLUMN "isAvailable" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "ContactMessage" ADD COLUMN "isRead" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "isResolved" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX "Wallpaper_isAvailable_idx" ON "Wallpaper"("isAvailable");

-- CreateIndex
CREATE INDEX "ContactMessage_isResolved_idx" ON "ContactMessage"("isResolved");
