USE review_kantin;
GO

IF OBJECT_ID('dbo.AUDIT_LOGS', 'U') IS NULL
BEGIN
    THROW 50011, 'Tabel dbo.AUDIT_LOGS belum tersedia. Jalankan skema database terlebih dahulu.', 1;
END
GO

CREATE OR ALTER TRIGGER dbo.TR_AUDIT_LOGS_AppendOnly
ON dbo.AUDIT_LOGS
INSTEAD OF UPDATE, DELETE
AS
BEGIN
    THROW 50010, 'AUDIT_LOGS bersifat append-only.', 1;
END;
GO

GRANT SELECT, INSERT ON OBJECT::dbo.AUDIT_LOGS TO praktikum_user;
DENY UPDATE, DELETE ON OBJECT::dbo.AUDIT_LOGS TO praktikum_user;
GO