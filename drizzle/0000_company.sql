CREATE TABLE studio_members (
  org TEXT NOT NULL, id TEXT NOT NULL, email TEXT NOT NULL, account TEXT,
  label TEXT NOT NULL, role TEXT NOT NULL, rights TEXT NOT NULL, enabled INTEGER NOT NULL DEFAULT 1,
  rev INTEGER NOT NULL DEFAULT 1, stamp TEXT NOT NULL,
  PRIMARY KEY(org,id), UNIQUE(org,email), UNIQUE(org,account)
);
--> statement-breakpoint
CREATE TABLE studio_work (
  org TEXT NOT NULL, id TEXT NOT NULL, rev INTEGER NOT NULL,
  stamp TEXT NOT NULL, modified TEXT NOT NULL, doc TEXT NOT NULL,
  PRIMARY KEY(org,id)
);
--> statement-breakpoint
CREATE TABLE studio_log (
  org TEXT NOT NULL, stamp TEXT NOT NULL, actor TEXT NOT NULL,
  subject TEXT NOT NULL, event TEXT NOT NULL, at TEXT NOT NULL, detail TEXT NOT NULL,
  PRIMARY KEY(org,stamp)
);
--> statement-breakpoint
CREATE INDEX studio_log_date ON studio_log(org,at);
