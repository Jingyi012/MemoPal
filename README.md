# MemoPal

MemoPal combines listening, speaking, reading and writing with memory palaces
and scheduled review. Learners can use published courses or create their own. This repository is the single source of truth for
the mobile app, administration portal, API, deployment configuration, product
documentation, and contributor guidance.

## Repository layout

```text
apps/
  mobile/       Expo / React Native application
  admin/        React administration portal
  api/          ASP.NET Core API and tests
.github/
  skills/       Reusable technology/workflow skills
  workflows/    CI and deployment automation
AGENTS.md       Repository-wide coding-agent instructions
deploy/         Shared Docker Compose and nginx configuration
docs/           Product and architecture documentation
```

See the [mobile setup](apps/mobile/README.md) and [documentation index](docs/README.md).

## Development

Install JavaScript dependencies once from the repository root:

```bash
npm install
```

Common commands:

```bash
npm run dev:mobile
npm run web:mobile
npm run android
npm run check:mobile
npm run dev:admin
npm run check:admin
dotnet test MemoPal.slnx
```

`npm run android` builds and installs the Android development client locally
with Expo and the local Android SDK. It does not use EAS or a cloud build. The
local build uses the debug signing certificate, so register that SHA-1 with
Google OAuth when testing native Google Sign-In locally. EAS preview and production builds use the profiles in
`apps/mobile/eas.json`. Use `Build MemoPal Android UAT APK` for downloadable
UAT APKs from `uat`. The two protected Android production workflows run on
`main` with `BUILD-PROD`. See the [release guide](apps/mobile/README.md).
EAS preview builds receive an automatically increasing
Android build number, so `app.json` does not need to be edited for every APK.

Copy each checked-in `.env.example` to its local `.env` file as needed. Real
credentials, runtime uploads, build output, and local databases must never be
committed.

Coding-agent conventions are centralized under
[`docs/agent-instructions/`](docs/agent-instructions/README.md). Start with
[`AGENTS.md`](AGENTS.md), then read the relevant document before editing
mobile, admin, or API code. The instruction index is available at
[`docs/agent-instructions/README.md`](docs/agent-instructions/README.md).

The API applies pending EF Core migrations at startup by default. Set
`Database__ApplyMigrationsOnStartup=false` when migrations are owned by a
deployment job instead.
