-- Add Monitor as a staff function without changing existing staff.
ALTER TYPE "StaffMemberType" ADD VALUE IF NOT EXISTS 'monitor';
