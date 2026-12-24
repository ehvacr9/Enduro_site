CREATE TABLE completions (
 player INTEGER NOT NULL REFERENCES players(id),
 device TEXT NOT NULL,
 slot INTEGER NOT NULL,
 earned INTEGER NOT NULL,
 rides INTEGER NOT NULL,
 PRIMARY KEY(player,device,slot)
);
--> statement-breakpoint
CREATE TABLE journeys (
 player INTEGER NOT NULL REFERENCES players(id),
 slot INTEGER NOT NULL,
 score INTEGER NOT NULL,
 summary TEXT NOT NULL,
 trace TEXT NOT NULL,
 PRIMARY KEY(player,slot)
);
