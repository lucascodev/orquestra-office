export const DEMO_NOTES = {
  layers: ["Layered architecture", "The domain imports neither Node nor HTTP. Each context has domain, application and infra; the architecture test stops the rest. See [[Tests without dependencies]].", ["architecture"]],
  tests: ["Tests without dependencies", "Everything runs with node --test, without npm. Collector and runner with npm test in their folder; page and hooks with node --test directly.", ["tests"]],
  hooks: ["Hooks on Windows", "git is called with NoDefaultCurrentDirectoryInExePath=1, or a git.exe planted in the project would run. See [[Layered architecture]].", ["hooks", "security"]],
  commits: ["Commits", "type(scope): description, one per logical part and without a co-author.", ["git"]],
  language: ["Reply in English", "Every conversation and every on-screen text in English, and so are the names in the code.\n\n**Why:** the team reads English.\n\n**How to apply:** it also goes for the messages of [[Commits]].", []],
  release: ["Release queue", "The new version goes out on Friday, once the CI passes:\n\n1. tag\n2. release notes\n3. project page", []],
  orders: ["Orders dashboard", "The dashboard is at the address `/admin/orders`. The numbers match [[Database]].", []],
  checkout: ["Checkout with Stripe", "The webhook checks the signature before anything else; the secret is in the staging vault. See [[Staging deploy]].", ["payment", "security"]],
  staging: ["Staging deploy", "make deploy-staging, then the migrations with npx prisma migrate deploy. Never run the migration before the deploy.", ["deploy"]],
  database: ["Database", "Postgres 16. Partial index on open orders; do not swap it for a plain index without measuring.", ["database"]],
  physics: ["Physics", "Rapier, fixed step of 1/60. Our own physics was dropped because replays need determinism.", ["physics"]],
  targets: ["Platforms", "Web and desktop. Mobile waits until after the prototype. See [[Physics]].", ["scope"]],
};
