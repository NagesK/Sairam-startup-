-- CreateEnum
CREATE TYPE "Department" AS ENUM (
  'CSE',
  'ECE',
  'MECH',
  'CIVIL',
  'EEE',
  'IT',
  'AIDS',
  'CSBS',
  'EI',
  'MECHATRONICS',
  'CCE',
  'AIML',
  'CYBERSECURITY',
  'IOT',
  'EICE',
  'CSE_MTECH'
);

-- AlterTable
ALTER TABLE "users"
ADD COLUMN "department" "Department";