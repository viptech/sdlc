# Architecture proposals for NestJS

**These are proposals, not rules.** Nothing here applies to a project until the person has accepted it for that project.

- Offer a proposal only when its "When" is true and the requirements, a number or a problem of this project show it. If it
  is not true, do not mention it and do not prepare for it "just in case".
- Offer it as a fork: the options, what each costs now and makes hard later, your recommendation.
- An accepted proposal goes into the architecture document, "Decisions", with its reason **and the rules it brings**: the
  people who write and review the code read that document, not this file. A rejected one goes there in one line.
- An existing project that solves the same thing in another way keeps its way.

## The database layer

**When:** a new app, or a named problem with the layer of an existing one.

List the main operations from the requirements, one line each, and sort them:

- **simple:** create, read, change or delete by key, a list with filters, a record with its relations, a count or a sum with
  a filter;
- **SQL:** locks, `ON CONFLICT` with expressions, window functions, recursive queries, stock or balance calculations,
  reports over several tables.

**First the limits.** Any of these means SQL through the driver (`pg`), whatever the table says:

- an instance gets less than 512 MB and this cannot be raised (measured on Prisma 8; for 7 measure first);
- half or more of the listed operations are SQL: they would be written as the same SQL through Prisma, with a description
  of every column on top, and paid for in memory and time.

**Then the signs:**

| Sign | Prisma | SQL through the driver |
|---|---|---|
| Typical app | admin panel, catalogue, booking, content | accounting, stock, payments, analytics |
| Load | ordinary | every millisecond or instance counts |
| Schema | tables, relations, a few special constraints | much logic in the database: functions, triggers |
| People | want typed models, know little SQL | read and write SQL with confidence |

- **The signs disagree or there are none: Prisma** for a new app. Typed queries save more than they cost while the load is
  small.
- One or two special constraints do not decide: they are added to a migration as SQL. Neither does row level security,
  which is possible with both.
- One layer for the whole app. "Prisma for the simple tables, the driver for the rest" pays the memory and the second
  description of the schema for a small part of the queries. Rare SQL inside a Prisma app goes through Prisma itself.
- **An existing app keeps its layer** until the person names a problem that the other one solves. "Our usual set has another
  one" is not such a problem: say so, and what the move costs. If there is a problem, or the person still wants the move,
  try one module first. Two layers live side by side only during that trial, and one of them is removed after it. For a
  move to Prisma see `nestjs-prisma.md`, "Moving an existing app to Prisma".

Without Prisma: one `pg.Pool` in `database/`; one function there opens the transaction and passes `tx`; repositories hold
the SQL and map a row to a typed object; migrations are numbered SQL files, run by an existing tool chosen from its current
documentation. TypeScript does not see a mistake in SQL, so every repository method has a test on a real database.

## Several companies in one application

**When:** the application serves several companies (tenants) that must not see each other's data. One company with many
users is not this case: there a check of the owner and the role is enough.

| Option | Good for | Price |
|---|---|---|
| A tenant column, a filter in every query | few tables, a small team, a leak is not a disaster | one forgotten filter shows another company's data |
| A tenant column and row level security | many companies, sensitive data | every query runs in a transaction, the policies need tests |
| A schema for each company | tens of companies that differ or are restored separately | every migration runs once per company |
| A database for each company | a few large ones, or a contract demands it | the most work to run, reports over all are hard |

Recommend the second when a leak between companies would be serious, otherwise the first. The tenant column is there from
the first migration in both, so the first can grow into the second.

**Rules it brings, for both options with a column:** the tenant comes from the session, never from the request; it is part of
unique keys and of the indexes of lists; a test signs in as one company and asks for the data of another.

**Also, for row level security:**

- One function, such as `withTenant(tenantId, fn)`, opens the transaction, first sends
  `select set_config('app.tenant_id', $1, true)` and only then calls `fn(tx)`. The `true` limits it to this transaction, so
  the next user of the connection does not inherit it.
- Business code receives only this `tx`. The pool or client itself is not exported from `database/`.
- Every table with the tenant column has `ENABLE` and `FORCE ROW LEVEL SECURITY`. A test reads `relrowsecurity` and
  `relforcerowsecurity` from `pg_class`, so a new table cannot be forgotten.
- The application's role is neither a superuser nor `BYPASSRLS`: the policies do not work for those. The same in tests,
  where the container's default user is a superuser and would hide a leak.
- Work without a session is decided at the start, not when it breaks:
  - the login looks for a person before the company is known: a narrow database function (`SECURITY DEFINER`, a fixed
    `search_path`, its owner has `BYPASSRLS`) returns only what the login needs, or the table of accounts has no tenant
    column;
  - a queue task carries the tenant that the server put into it, and the handler starts with `withTenant`;
  - a scheduled job takes the list of companies and opens a transaction for each;
  - a migration that changes rows of all companies runs under a separate role with `BYPASSRLS`, which the application does
    not have: `FORCE` limits the owner of the table too.

## Repeating a refused transaction

**When:** many people change the same rows at once, transactions lock several rows, or the isolation is stricter than the
default. PostgreSQL then refuses some of them with `40P01` or `40001`, and neither the driver nor Prisma repeats them.

**Rules it brings:** one shared function repeats the whole transaction a few times; the transaction does nothing outside the
database; a test provokes a deadlock. Otherwise such an error is an ordinary failure, and the person presses the button again.
