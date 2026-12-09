-- Dispensa geral da chamada, distinta de dispensa médica.
ALTER TYPE "AttendanceStatus" ADD VALUE IF NOT EXISTS 'dispensed';
