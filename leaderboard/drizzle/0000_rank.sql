CREATE TABLE players (
 id INTEGER PRIMARY KEY,
 digest TEXT NOT NULL UNIQUE,
 nickname TEXT NOT NULL,
 lookup TEXT NOT NULL UNIQUE
);
--> statement-breakpoint
CREATE TABLE runs (
 ticket TEXT PRIMARY KEY,
 division TEXT NOT NULL,
 bike INTEGER NOT NULL,
 started INTEGER NOT NULL,
 player INTEGER REFERENCES players(id),
 score INTEGER,
 finished INTEGER
);
--> statement-breakpoint
CREATE INDEX runs_by_age ON runs(started);
--> statement-breakpoint
CREATE TABLE best (
 division TEXT NOT NULL,
 player INTEGER NOT NULL REFERENCES players(id),
 bike INTEGER NOT NULL,
 score INTEGER NOT NULL,
 finished INTEGER NOT NULL,
 PRIMARY KEY(division,player)
);
--> statement-breakpoint
CREATE INDEX leaderboard ON best(division,score,finished,player);
