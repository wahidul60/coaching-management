/*
  Warnings:

  - You are about to drop the column `category_id` on the `courses` table. All the data in the column will be lost.
  - You are about to drop the `course_categories` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `category` to the `courses` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "courses" DROP CONSTRAINT "courses_category_id_fkey";

-- AlterTable
ALTER TABLE "courses" DROP COLUMN "category_id",
ADD COLUMN     "category" VARCHAR(100) NOT NULL,
ALTER COLUMN "created_by" SET DATA TYPE TEXT;

-- DropTable
DROP TABLE "course_categories";
