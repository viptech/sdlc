# NestJS

The repository's own conventions win over this file. Read the installed versions from `package.json` first.

## Look for

- `nest-cli.json`: one app, or a monorepo with `apps/` and `libs/`.
- The ORM (TypeORM, Prisma, Mongoose), its version, and where migrations live.
- What `main.ts` and `APP_*` providers set globally: pipes, guards, filters, interceptors, prefix, versioning.
- How access is checked, and whether routes are closed or open by default.
- The test runner. New CommonJS projects come with Jest and new ESM ones with Vitest, so read it, never assume.

## Code

- One feature, one module. Export only what other modules use. Untangle a circular import by moving the shared part;
  `forwardRef` is the last resort.
- Controllers translate HTTP. Logic lives in services. No database calls from controllers.
- Constructor injection. Request scope only with a reason: it spreads to everything that depends on it.
- Every input has a DTO with validation. Check that the global `ValidationPipe` uses `whitelist: true`, because otherwise
  undeclared fields pass through; `forbidNonWhitelisted: true` rejects them; `transform: true` gives real types.
- `useGlobalGuards()` in `main.ts` cannot inject dependencies. `APP_GUARD` in a module can.
- Return data and let Nest respond. With `@Res()`, use `passthrough: true`.
- Throw Nest HTTP exceptions with a clear message and no internal details.
- Read configuration the way the app does, not from `process.env` in random places.

## Data

- Parameters, never string concatenation, in raw queries. No `$queryRawUnsafe` with user input.
- Several writes that belong together share one transaction, and every call inside uses the transaction's client.
- Lists have a limit. Relations are loaded with the query, not one by one in a loop.
- Uniqueness and simultaneous writes are protected by the database, not by "check, then insert".
- Never edit a migration that was already merged; add a new one. No `synchronize: true` outside tests.
- A change to a table with data says what happens to the existing rows.

## Tests

- Unit: `Test.createTestingModule`, replacing only what crosses the process boundary.
- HTTP behaviour (validation, access, status codes): e2e over the real module. `main.ts` does not run in e2e tests, so
  pipes and guards set there are missing unless the test applies the same setup.
- Test the refusals too: no login, somebody else's object, invalid body, a missing record.

## Run and verify

Start with the repository's script and its local services. Send the scenario's requests with `curl`, and check status,
body and what was actually stored. Watch the log for errors: some dependency-injection mistakes show only at start.

## Review

- A new route without an access check, or one that trusts an id without checking the owner.
- A DTO field that lets the client set a role, an owner or a price.
- A response that returns the whole entity, with a password hash or private fields.
- Secrets or personal data in logs. CORS open to everyone together with credentials.
- A promise without `await`. An external call with no timeout. A queue handler that breaks when run twice.

## New app

`nest new`. It asks for the module system, which also decides the test runner (`--type esm` or `--type cjs`), and takes
`--package-manager`. In an existing repository add `--skip-git`.
