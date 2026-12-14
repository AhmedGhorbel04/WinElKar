# Engineering decisions

- Keep the prototype free and deploy only with explicit approval. Local development should work without cloud credentials.
- Use Node 22.16 and pnpm 10.34.10. Registry checks found Next 16.5.1 supports React 19 and Node 20.9 or newer. next-intl 4.17.3 accepts Next 16. Prefer TypeScript 5.9.3 because the checked ESLint tooling excludes 7. Vitest 5.1.2 accepts Node 22.12 and later on the 22 line.
- Use the Expo SDK's own React Native compatibility matrix when adding the driver workspace. Avoid forcing a single renderer version across native and web.
- Keep a credential-free environment template locally. Generate it from tracked configuration if needed. Do not track environment files.
- Require a separate environment for synthetic GPS. Never use a demo toggle to bypass authentication on operational routes.
- ESLint 9 is the last common version accepted by the React, accessibility and import plugins in the Next.js preset. It is past support. Recheck their peer ranges before upgrading the preset or replacing the plugins.
