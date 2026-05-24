-- Create OrderStatus enum type
CREATE TYPE "OrderStatus" AS ENUM ('pending', 'paid', 'failed');

-- Drop the text default before altering the column type
ALTER TABLE "Order" ALTER COLUMN "status" DROP DEFAULT;

-- Alter Order.status column with USING clause to preserve data
ALTER TABLE "Order" ALTER COLUMN "status" TYPE "OrderStatus" USING "status"::"OrderStatus";

-- Set the new default
ALTER TABLE "Order" ALTER COLUMN "status" SET DEFAULT 'pending';

-- Add expiresAt column for stale order cleanup
ALTER TABLE "Order" ADD COLUMN "expiresAt" TIMESTAMP(3);
