# Database Guidelines

> How this project talks to its database. Delete any section below that this
> project has no answer for — an empty section costs the reader a scroll and
> teaches them the file is not maintained.

---

## Overview

Which query layer or ORM is actually used, and where it is configured. Migrations:
how they are authored, reviewed and applied. Transactions: how they are scoped and
who is allowed to open one.

<!-- Replace with this project's real answer, e.g.
We use sqlc over PostgreSQL. Queries live beside the migration that created the
table; `db.WithTx` is the only way to open a transaction, and only handlers may call it. -->

---

## Query Patterns

How queries are written and where the boundaries are (batching, N+1, what a
"query" file is allowed to contain).

<!-- Replace with a real 5-10 line excerpt from this repo. -->

---

## Naming Conventions

Tables, columns, indexes and constraints.

<!-- Replace with the actual rules, e.g. table names are plural snake_case;
index names are `idx_<table>_<column>`. -->

---

## Common Mistakes

Database mistakes this team has actually made, each with what broke.

<!-- Replace with a real incident, or delete this section. -->
