# nestjs-starter

A NestJS starter project that holds **reusable NestJS modules**.

This repository is not an application. You can start it like any NestJS project, but it does nothing: it has no  business logic. It is the **source of reusable modules** for our scaffold CLI.

## Running the project locally

You only need to run the project when you work on the reusable modules: to check that they compile, start and pass their tests.

```bash
npm install
cp -n .env.example .env
docker compose -f docker-compose.postgres.yml up -d

npm run start         # start once
npm run start:dev     # start in watch mode
npm run build         # compile to dist/
```

With no modules imported in `AppModule`, the app starts and listens on `PORT` (default `3000`), but it has no routes.

```bash
npm run test          # unit tests (Vitest)
npm run test:e2e      # e2e tests
npm run test:cov      # coverage
npm run lint          # oxlint
npm run format        # prettier
```
