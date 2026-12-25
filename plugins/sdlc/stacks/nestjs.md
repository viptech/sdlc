# NestJS

The repository's own conventions win over this file. Read the installed versions from `package.json` first.

## Look for

- `nest-cli.json`: one app, or a monorepo with `apps/` and `libs/`.
- The database layer: an ORM and its version, or a plain driver, and where migrations live. **With Prisma, read
  `nestjs-prisma.md` beside this file too.**
- What `main.ts` and `APP_*` providers set globally: pipes, guards, filters, interceptors, prefix, versioning.
- How access is checked: in the service or on a gateway before it, and whether routes are closed or open by default.
- Where the configuration is read, and the shape of errors and lists: clients already depend on it.
- Whether there is a worker, queues or scheduled jobs, and how many instances run.
- The test runner and the linter, whether they really run, and **which database the tests use**. Check this before the
  first run.
- ESM or CommonJS: in ESM, relative imports end in `.js`.

## Structure

An existing app keeps its own layout. A new one starts with this, creating a folder only when there is something for it:

```
src/
  main.ts                     starts the API
  worker-main.ts              starts the worker, if there are queues
  app.module.ts               joins the modules
  worker/worker.module.ts     the modules the worker needs
  modules/
    orders/                     one domain area, one module
      orders.module.ts
      orders.controller.ts        HTTP: route, DTO, access, a call to the service
      orders.service.ts           business rules
      orders.repository.ts        database queries only
      orders.processor.ts         queue handler: only calls the service
      use-cases/                  complex scenarios, one file each
      dto/                        input
      entities/                   shape of the response
      utils/                      plain functions of this module only
      items/                      a nested module, built the same way
  integrations/<service>/     other systems: s3/, mail/; calls only
  database/                   connections: prisma/ or pg/, redis/
  common/                     guards/ filters/ interceptors/ decorators/ pipes/ dto/
  utils/<domain>/             shared plain functions: dates/, money/
  config/                     the only place that reads process.env
prisma/                       Prisma 7; without Prisma only migrations/ and seeds/, in the root
  schema.prisma               generator and datasource
  models/<name>.prisma        models in separate files
  migrations/  seeds/
test/                         mirrors src/, plus e2e/, integration/, helpers/ and fixtures/
```

- **A request goes one way:** controller → service or use case → repository or integration. Every module that works with
  the database has a repository, and only repositories run queries.
- A module does not read another module's tables: it calls that module's service. Export only what others really use.
- A use case appears when a scenario has several steps or touches several modules. Simple actions stay in the service.
- Split a file by meaning. Past about 300 lines, look for the part that has its own job.
- An interface with an injection token only when there are two implementations, such as local files and S3.
- Something moves to a shared folder when a second module needs it, not before.
- `@Global()` only for infrastructure such as the database. Other dependencies are visible in `imports`.
- Untangle a circular import by moving the shared part; `forwardRef` is the last resort.
- Prisma 8 has another layout: see `nestjs-prisma.md`, "Schema and migrations".

## HTTP

**Input**

- Every input (body, query, path parameters) is checked at the edge. No `any`. One global pipe for the whole app, and an
  app has one way of doing it, never two:
  - **A new app (Nest 12 or later): Zod schemas** in `dto/`, passed as `@Body({ schema })`, `@Query({ schema })`,
    `@Param('id', { schema })`, with `StandardSchemaValidationPipe`. Types come from `z.infer`, and Swagger is built from
    the same schemas (Zod 4.2 or later).
  - **An app that already uses `class-validator` keeps it:** `ValidationPipe` with `whitelist`, `forbidNonWhitelisted` and
    `transform`.
- If a package shares schemas with the frontend, the API uses those schemas and does not describe the same input again.
- **A forgotten schema means no check at all:** `StandardSchemaValidationPipe` lets the data through silently. Extend it so
  that a body, query or path parameter without a schema is an error, and cover this with a test.
- In a new API extra fields are refused, not silently dropped: `z.strictObject`.
- `limit` of a list has an upper bound, normally 100.
- The client never sends what the server decides: author, role, price, status. The author comes from the session.

**Responses**

- What goes out is an entity class built with `fromModel`, never a database row: no password hash or private field leaks.
- All lists look the same: `{ data, pagination: { page, limit, total } }`.
- Return data and let Nest respond. `@Res()` only for files and streams, with `passthrough: true` where it is enough.
- Swagger describes requests and responses: the frontend takes the contract from it.

**Errors**

- Services throw Nest HTTP exceptions with a clear message. One global filter gives every error the same shape:
  `{ statusCode, message, fields? }`.
- Failed validation is 422 with `fields: { "<field>": "<message>" }`, built in the pipe's `exceptionFactory`; nested fields
  use a path such as `items.0.price`. An issue of a single `@Param` or `@Query` value has an empty path: put in the name.
- **When an existing API is rewritten, its status codes, error shape and treatment of extra fields stay as they are.** The
  clients rely on them, so they win over this file. Record them before the rewrite.
- For an unexpected error the client gets a general text; the details go only to the log.
- **`catch` does not change what the error means.** A known exception goes on as it is. "Not found" is thrown for a missing
  record, not for any failure.
- **Inside `try`, always `return await`.** Without `await` the rejection skips the `catch`.
- Database errors are translated in one place: a duplicate is 409, a missing record 404.

**Access**

- **Routes are closed by default** through `APP_GUARD`; open ones are marked `@Public()`. If a gateway checks the login
  before the service, the project says so in writing.
- Besides the login, check the owner: somebody else's id gives 404.
- No login is 401, no permission is 403.
- Global pipes, guards, filters and interceptors are registered with `APP_*` in a module, not in `main.ts`: they can inject
  dependencies and also work in e2e tests.

## Code

- TypeScript `strict` in a new app. No new `any`, `@ts-ignore` or `as` that hides a mismatch.
- The linter reports a forgotten `await` as an error: `no-floating-promises`, and `return-await` with `in-try-catch`.
- **Everything that runs the code must emit decorator metadata** (`emitDecoratorMetadata` with `tsc` or SWC): dev mode,
  tests and the production build. `tsx` and `esbuild` do not: injection by type breaks, and Swagger silently loses the
  fields.
- Constructor injection. Request scope only with a reason: it spreads to everything that depends on it.
- Files are kebab-case with their role: `order-number.service.ts`.

**Configuration**

- Only `config/` reads `process.env`. It exports one typed object, and the rest of the code imports it.
- Variables are checked with Zod at the start. If a required one is missing, the app does not start and names it. No
  silent defaults such as `default-bucket`.
- A new variable is added to `.env.example` in the same change, without a real value.

**Logs**

- Nest's `Logger`, no `console`. Log the request id and the entity id; never passwords, tokens or personal data.

## Data

**Queries**

- Queries live only in repositories. A repository returns data and throws no HTTP exceptions.
- Select only the needed fields, together with the relations: no queries in a loop.
- Parameters, never string concatenation, in raw SQL. No `$queryRawUnsafe` with user input.
- Filters and sorting of lists have indexes. The order is always unambiguous, for example date, then id.

**Writes**

- Several writes that belong together share one transaction. The service or use case opens it and passes `tx` to the
  repository methods, and every call inside uses that `tx`.
- No calls to other systems inside a transaction.
- **The database protects simultaneous writes:** a unique key, an atomic `increment` or a lock, not "read, check, write".
  A transaction alone does not prevent this. The same goes for running numbers: a number that starts again every year has
  the year in it or in its unique key.
- A repeated command creates no duplicate: a unique key or an `Idempotency-Key`.
- PostgreSQL can refuse a transaction because of another one (`40P01`, `40001`). Neither the driver nor Prisma repeats it:
  one shared function repeats the whole transaction a few times.

**Many tenants in one database**

- The tenant comes from the session, never from the request.
- **With row level security** one function, such as `withTenant(tenantId, fn)`, opens the transaction, first sends
  `select set_config('app.tenant_id', $1, true)` and only then calls `fn(tx)`. The `true` limits it to this transaction, so
  the next user of the connection does not inherit it.
- Business code receives only this `tx`. The pool or client itself is not exported from `database/`.
- Every table with tenants has `ENABLE` and `FORCE ROW LEVEL SECURITY`. A test reads `relrowsecurity` and
  `relforcerowsecurity` from `pg_class`, so a new table cannot be forgotten.
- **The application's role is neither a superuser nor `BYPASSRLS`:** the policies do not work for those. The same in tests,
  where the container's default user is a superuser and would hide a leak.

**Types**

- **Money is a whole number of the smallest unit** (12550 for 125.50) together with the currency, in the database and in the
  API, never `Float`. A 32-bit `Int` ends at about 21 million of the main unit; larger sums need `BigInt`, which has to be
  converted for JSON. Rounding is done by one shared function.
- Moments are `timestamptz`, a calendar day is `date`.
- A fixed set of values, such as a status, is an enum, not a free string.

**Migrations**

- Never edit a migration that was already merged; add a new one. No `synchronize: true` outside tests.
- A change to a table with data says what happens to the existing rows. A column is dropped in a separate step, when no
  running code reads it.

## Outside the process

**Other systems**

- Every call has a timeout.
- Repeat only temporary failures (network, 429, 5xx), a few times with a growing pause. A command that creates something is
  repeated only with an idempotency key.
- Check the answer of somebody else's API where it enters the app.

**Queues and schedules**

- Long work (import, export, mailing) runs in the worker. The API returns the task id at once.
- A handler can safely run twice. `attempts` and `backoff` are set explicitly. After the last failure the task's status is
  "failed", not "processing" for ever.
- A scheduled job runs on one instance only: otherwise three copies of the service start it three times.
- State that must not be lost is not kept in the memory of the process.

**Life of the service**

- `enableShutdownHooks()`: on stop, the service closes connections and finishes what it started.
- `GET /health` answers whether the service is alive.

## Tests

**What to test how**

- Plain functions: ordinary tests without Nest and mocks.
- Services and use cases: `Test.createTestingModule`, replacing only repositories and integrations. Check the result and
  the rules, not that a method was called with the same arguments.
- Repositories: on a real database. A mocked ORM notices neither a wrong query nor a broken unique key.
- HTTP: e2e over the real `AppModule` for validation, access, status codes and the shape of errors. What `main.ts` sets up
  does not run there. A global guard that a test has to replace is registered with `useExisting`, not `useClass`.
- **Integrations: against the real other system where that is possible** — its sandbox, a test account, or a container with
  the same service. These tests are a separate suite with its own command, are visibly skipped when there is no access, and
  never use production or real customers' data. Where it is not possible, replace the network with recorded real answers.
  The other suites always replace integrations.
- No tests like `should be defined`.

**What must be covered**

- Refusals: no login 401, no permission 403, somebody else's record 404, invalid body 422, a duplicate 409.
- The response has no password or private fields.
- Counters, balances and statuses: two simultaneous requests.
- A queue handler that runs twice creates no duplicate.
- What depends on the date: a fixed time, including the turn of the day and of the year.
- A bug fix starts with a test that fails before the fix and passes after it.

**Running**

- **Tests never touch the working or the development database.** In a new app, Testcontainers starts a clean one with the
  migrations applied and removes it afterwards.
- Command-line tools and child processes (migrations, a seed) read `.env` by themselves and silently take the development
  database. Give them the test `DATABASE_URL` explicitly.
- Every test creates its own data and does not depend on the order.
- Tests that did not run are reported as not run.

## Run and verify

- Start with the repository's own script and its local services (database, Redis), and the worker if there are queues.
- Send the scenario's requests with `curl`: check the status, the body and **what was actually stored**.
- Watch the log for errors: some dependency-injection mistakes show only at start.
- Try the awkward cases: no login and somebody else's id; an extra field in the body, `limit=100000`; the same request twice
  in a row and two at once; the other system unavailable.
- Apply the migrations to an empty database and to one with data.
- Finish with a production build and start that build, not only the dev mode.

## Review

Use the sections above as the checklist. Look for these first:

1. `return` without `await` inside `try`, or a forgotten `await`;
2. a `catch` that changes what the error means or hides it;
3. "read, check, write" without protection in the database, counters and numbers above all;
4. several related writes without a transaction, or a query inside one that does not use its `tx`;
5. a list without a limit, a query in a loop;
6. money as a fraction, a moment without a time zone;
7. an external call without a timeout, a repeated command without an idempotency key;
8. a queue handler that breaks when run twice, a scheduled job that runs on every instance;
9. a migration that loses data or breaks the version of the code still running.

In an app that follows the structure above, also a query outside a repository or a read of another module's tables. With
Prisma, also the "Review" section of `nestjs-prisma.md`.

Security:

- a new route without a check of the login or the owner;
- a DTO that lets the client set a role, an author or a price;
- a response that returns the whole database row;
- passwords, tokens or personal data in logs; the text of an internal error sent to the client;
- CORS open to everyone together with credentials; a login without a limit of attempts;
- raw SQL, or the address of an outgoing request, built from user input;
- a file upload without a limit of size and type.

## Choosing the database layer

For a new app, or when someone names a problem with the layer of an existing one. It is expensive to change later, so it is
a fork: say what the choice rests on, give a recommendation and let the person confirm it. Record it with the reasons.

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
- Row level security is possible with both and does not decide. Neither do one or two special constraints: they are added
  to a migration as SQL.
- One layer for the whole app. "Prisma for the simple tables, the driver for the rest" pays the memory and the second
  description of the schema for a small part of the queries. Rare SQL inside a Prisma app goes through Prisma itself.
- **An existing app keeps its layer** until the person names a problem that the other one solves. "Our usual set has another
  one" is not such a problem: say so, and what the move costs. If there is a problem, or the person still wants the move,
  try one module first. Two layers live side by side only during that trial, and one of them is removed after it. For a
  move to Prisma see `nestjs-prisma.md`, "Moving an existing app to Prisma".

Without Prisma: one `pg.Pool` in `database/`; one function there opens the transaction and passes `tx`; repositories hold
the SQL and map a row to a typed object; migrations are numbered SQL files, run by an existing tool chosen from its current
documentation. TypeScript does not see a mistake in SQL, so every repository method has a test on a real database.

## New app

Suggest this set and let the person confirm it. Read the generator's current help and the current documentation first:
what is written here about versions and defaults may be out of date.

**Versions**

- The latest stable version of everything at the moment of installation, never an rc, beta or canary. The `latest` tag on
  npm does not guarantee this, so look at the version itself.
- Packages that belong together have the same version, such as `prisma` and `@prisma/client`: their `latest` tags can
  point at different major versions. Prisma 8 has other packages: `nestjs-prisma.md`, "Before writing code".

**Ask the person**

- The HTTP adapter: take the options from Nest's current documentation, such as Express or Fastify, and name the difference
  in a line each. Without special load requirements suggest Express.
- How people log in, unless the idea already says it.
- The database layer, with your recommendation and the operations it rests on. If the idea does not say it, ask about the
  memory of an instance, the expected load and who will write SQL.

**The set**

- `nest new` with TypeScript strict, the generator's default module system and the test runner that comes with it. In an
  existing repository add `--skip-git`.
- `--no-observe`: otherwise the generator can add `@nestjs/observe`, which sends logs and errors to an outside service once
  it is connected. Monitoring is the person's decision.
- PostgreSQL, with the layer chosen in "Choosing the database layer", and repositories in every module that works with the
  database.
- Zod for the input, through `StandardSchemaValidationPipe`, and for the configuration.
- The linter the generator installs, with a forgotten `await` (see Code) and `any` as errors. Check that the rules work: a
  deliberate mistake must fail.
- helmet, and `@nestjs/throttler` at least on the login.
- Testcontainers for the database in tests. The generator puts unit tests beside the code: move them to `test/` and point
  the runner's config there.
- Only when needed: BullMQ with Redis for long work, `@nestjs/schedule` for scheduled jobs.
- Before adding a library or writing your own locks, repeats or idempotency, look for Nest's own package.
