# Prisma in NestJS

Read this together with `nestjs.md`, only when the project uses Prisma or is about to. Whether to take it at all is decided
in `nestjs.md`, "Choosing the database layer". Points marked *(checked)* were tried on Prisma 8.0.1 or 7.10.1 with
PostgreSQL 17; a newer version may differ.

## Before writing code

- Read the installed version first. **7 and 8 are different products** with different packages, API and schema files, and
  an answer from memory is usually about 7 or older.
- **Prisma 8 ships its own instructions:** `node_modules/@prisma/orm-postgres/skills/prisma-8/SKILL.md` and `references/`
  beside it. They describe exactly the installed version and win over this file.
- For 7, read the documentation of version 7, not of the latest one.
- A new app takes the latest stable major. An existing one stays on its own: moving from 7 to 8 is a separate task with the
  person's yes, not a dependency update.

## One client per process

- The client is created once, as a provider in `database/`, and lives as long as the application. **Never create it per
  request, per transaction or per connection:** each new client builds its whole description of the schema again.
  *(checked)* CPU for a short transaction: the plain driver 0.2 ms, Prisma with one client 0.4–0.5 ms, a new client for
  each transaction 1.4 ms. Under full load the last one served 6 to 9 times fewer requests than the driver.
- If the project seems to need a client per transaction, for example to run on a connection it opened itself, the wiring is
  wrong: let Prisma open the transaction.
- Pool settings that Prisma does not expose go into your own `pg.Pool`, passed as `pg: pool`. Whoever creates the pool
  closes it: `close()` ends only what Prisma created.
- Separate pools for reading and writing are two clients, both created at the start.

## Transactions and tenants

- Prisma 8: `db.transaction(async (tx) => …, { isolationLevel, timeout })`. Set the timeout: without one the transaction
  stays open as long as the callback runs. A nested `tx.transaction` is a savepoint.
- Prisma 7: `$transaction(async (tx) => …, { maxWait, timeout })`. The defaults are 2 and 5 seconds: set both.
- **Row level security** works as in `nestjs.md`, "Many tenants in one database", with Prisma's own transaction and one
  shared client. *(checked on 8: 200 parallel transactions of two tenants on 5 connections, a part of them rolled back, not
  one foreign row)*
- Without tenants a repository gets the client by injection and uses it for single queries, and takes `tx` when it is called
  inside a transaction.
- In 8 a `tx` kept after its transaction refuses with `RUNTIME.TRANSACTION_CLOSED`, even while another tenant's transaction
  runs *(checked)*. A wrapper of your own around the connection loses this protection.
- Inside a transaction send queries one after another, not in `Promise.all`.

## Queries

- Go from the top and stop at the first that fits: the ORM; the SQL builder (8) for joins and aggregates; raw SQL for locks,
  `ON CONFLICT` with expressions, window functions and reports. For a hot query in 8 look at `db.prepare`.
- **A query of Prisma 8 is lazy: without `await` it is never sent, and there is no error.** Turn on
  `no-floating-promises` with `checkThenables: true`.
- Raw SQL in 8 returns only the columns that are declared: **a forgotten one silently disappears.** The declared type is not
  compared with the database either, so every raw query has a test on a real one.
- `undefined` and `null` are different. In a write, a field with `undefined` is skipped and `null` writes `NULL`. In a filter
  8 refuses `undefined`, while 7 drops the condition, and an update or delete then reaches more rows than intended.
- `int8` is a `bigint` in the ORM. In a raw query of 8 return a `bigint`, a `numeric` or an array of numbers as text or JSON,
  and convert it in the repository.
- When the created row is not needed, use the method that returns a count: the others read the whole row back.

## Errors

- `error.code` is Prisma's own code. The PostgreSQL one is in `sqlState` in 8, and in
  `error.meta.driverAdapterError.cause.originalCode` in 7 with the `pg` adapter. Read it in one shared function and test
  that function with a duplicate and with a deadlock.
- **The text of a Prisma 8 error (`RUNTIME.*`, `ORM.*`) can contain values from the rows.** Log its code, not its message or
  stack.

## Schema and migrations

- **One source of truth.** Either Prisma's migrations own the schema, or SQL migrations do and Prisma's description is
  derived from them, with a test that compares it with a freshly migrated database. Never both by hand.
- Layout for 8: `prisma orm init` puts the contract and `db.ts` in `src/prisma/` and migrations in `migrations/app/`. Keep
  the contract there and make `db.ts` a provider in `database/`. There is no seed command: a seed is an ordinary script.
- Layout for 7: point `schema` in `prisma.config.ts` at the `prisma/` folder, not at one file, and keep `schema.prisma` with
  the generator at its top, beside `migrations/`.
- Read every generated migration before applying it: **what Prisma cannot describe, it may offer to drop.** Outside its
  description stay functions, triggers, grants, `EXCLUDE` constraints and `FORCE ROW LEVEL SECURITY`; in 7 also policies,
  `CHECK` and indexes on expressions. They are written as SQL steps.
- Prisma's check does not notice that `FORCE ROW LEVEL SECURITY` was removed *(checked)*: the test from `nestjs.md` does.
- A schema pulled from an existing database needs corrections by hand. In 7 a partial unique index on a foreign key is read
  as a one-to-one relation.
- On its first use of the database 8 compares it with the description, reading its own `prisma` schema. If the application's
  role has no right to read it, the transaction fails: grant the right, or set `verifyContractSignature: false` and compare
  in tests.
- The command line sends telemetry: `PRISMA_DISABLE_TELEMETRY=1` in scripts and CI.

## Memory and speed

- Prisma 8 adds memory from the first second, because the whole description of the schema is loaded. *(checked: with about
  60 tables 115 MB more after the start; the application was killed in a container of 256 MB and was tight in 384)* Plan
  512 MB and measure.
- Published benchmarks use one client, prepared queries and no transactions. An application with a transaction per request
  gets less: measure its own scenario, in a container with the limits of production.

## Moving an existing app to Prisma

1. Write down what must get better, and the numbers that would stop the move: requests per second, p95, memory, lines of code.
2. Move one real module that has reads, writes and a lock, wired as above.
3. Measure it in the production image against the old version, and count how many queries stayed raw SQL.
4. Show the person the result. After their yes move the rest; after a no, return this module to the old layer.

Do not start with the whole application: the price shows on the first module.

## Review

Look for these first:

1. a client created anywhere except once at the start;
2. with tenants, a query past `withTenant`; anywhere, one inside a transaction that does not use its `tx`;
3. a query without `await`; `Promise.all` on one `tx`;
4. a raw query whose declared columns differ from its `SELECT`;
5. a filter that can receive `undefined`;
6. a migration that drops something Prisma does not describe;
7. `error.code` compared with a PostgreSQL code; the text of a Prisma error in the log.
