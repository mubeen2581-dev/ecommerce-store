/*
  Warnings:

  - Made the column `is_default` on table `tax_rules` required. This step will fail if there are existing NULL values in that column.
  - Made the column `created_at` on table `tax_rules` required. This step will fail if there are existing NULL values in that column.
  - Made the column `updated_at` on table `tax_rules` required. This step will fail if there are existing NULL values in that column.
  - Made the column `locale` on table `users` required. This step will fail if there are existing NULL values in that column.
  - Made the column `currency` on table `users` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "tax_rules" ALTER COLUMN "country_code" SET DATA TYPE TEXT,
ALTER COLUMN "region_code" SET DATA TYPE TEXT,
ALTER COLUMN "name" SET DATA TYPE TEXT,
ALTER COLUMN "is_default" SET NOT NULL,
ALTER COLUMN "created_at" SET NOT NULL,
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "updated_at" SET NOT NULL,
ALTER COLUMN "updated_at" DROP DEFAULT,
ALTER COLUMN "updated_at" SET DATA TYPE TIMESTAMP(3);

-- AlterTable
ALTER TABLE "users" ALTER COLUMN "locale" SET NOT NULL,
ALTER COLUMN "locale" SET DATA TYPE TEXT,
ALTER COLUMN "currency" SET NOT NULL,
ALTER COLUMN "currency" SET DATA TYPE TEXT;

-- RenameIndex
ALTER INDEX "idx_tax_rules_country" RENAME TO "tax_rules_country_code_idx";

-- RenameIndex
ALTER INDEX "idx_tax_rules_country_region" RENAME TO "tax_rules_country_code_region_code_idx";
