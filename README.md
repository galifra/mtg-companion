# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `oxlint-tsgolint` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.

## AI buddy (deck building / collection assistant)

The floating buddy widget calls a Cloudflare Pages Function (`functions/api/assistant.ts`)
backed by **Workers AI** (free tier — no API key, billing, or signup beyond your existing
Cloudflare account). It never runs under plain `vite dev`.

- Requires `wrangler login` once (the AI binding always calls Cloudflare's real inference
  service, even locally — there's no offline/local model emulation).
- Run `npm run dev:full` (proxies Vite through `wrangler pages dev` so the function is live).
- Production: works automatically once deployed — the `[ai]` binding in `wrangler.toml` is
  picked up with no extra setup.
- Model defaults to `@hf/nousresearch/hermes-2-pro-mistral-7b` (tool-calling capable); override
  with a `ASSISTANT_MODEL` var/secret if you want to try another function-calling model from the
  Workers AI catalog.
