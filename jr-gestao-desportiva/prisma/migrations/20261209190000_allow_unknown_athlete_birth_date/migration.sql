-- Cadastros incompletos não devem receber datas de nascimento fictícias.
ALTER TABLE "athletes" ALTER COLUMN "birthDate" DROP NOT NULL;
