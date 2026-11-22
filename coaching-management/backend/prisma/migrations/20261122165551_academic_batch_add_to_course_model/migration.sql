/*
  Warnings:

  - Added the required column `academic_batch` to the `courses` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "courses" ADD COLUMN     "academic_batch" VARCHAR(100) NOT NULL;
