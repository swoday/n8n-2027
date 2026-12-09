PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS runs (
 run_ref TEXT PRIMARY KEY, version INTEGER NOT NULL, state TEXT NOT NULL,
 snapshot_hash TEXT, preparer_ref TEXT, approved_hash TEXT, record TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS document_ledger (
 run_ref TEXT NOT NULL, document_ref TEXT NOT NULL, document_version INTEGER NOT NULL CHECK(document_version>0),
 status TEXT NOT NULL CHECK(status IN ('reserved','prepared','pending_reconciliation')), artifact_hash TEXT NOT NULL,
 record TEXT NOT NULL, external_draft_ref TEXT,
 UNIQUE(run_ref,document_ref,document_version), FOREIGN KEY(run_ref) REFERENCES runs(run_ref)
);
CREATE TABLE IF NOT EXISTS timesheets (
 timesheet_hash TEXT NOT NULL UNIQUE, run_ref TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS contractor_periods (
 contractor_ref TEXT NOT NULL, period_ref TEXT NOT NULL, run_ref TEXT NOT NULL,
 UNIQUE(contractor_ref,period_ref)
);
CREATE TABLE IF NOT EXISTS approvals (
 nonce_hash TEXT NOT NULL UNIQUE, run_ref TEXT NOT NULL, snapshot_hash TEXT NOT NULL,
 approver_hash TEXT NOT NULL, UNIQUE(run_ref,snapshot_hash)
);
CREATE TABLE IF NOT EXISTS prior_documents (document_ref TEXT NOT NULL, document_version INTEGER NOT NULL, record TEXT NOT NULL, UNIQUE(document_ref,document_version));
CREATE TRIGGER IF NOT EXISTS immutable_document BEFORE UPDATE OF artifact_hash,record ON document_ledger
BEGIN SELECT RAISE(ABORT,'DOCUMENT_VERSION_IMMUTABLE'); END;
CREATE TRIGGER IF NOT EXISTS permanent_reservations BEFORE DELETE ON document_ledger
BEGIN SELECT RAISE(ABORT,'RESERVATION_EXISTS'); END;
