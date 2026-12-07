# Contributing to MarkReview

Thank you for your interest in contributing to **MarkReview**! Whether you are fixing a bug, improving math/Markdown rendering, refining AI prompts, or enhancing the `markreview-verify` Agent Skill, contributions are warmly welcome.

## Development Setup

1. Clone the repository and install dependencies:
   ```bash
   git clone https://github.com/JackWilson-AI/MarkReview.git
   cd MarkReview
   npm install
   ```
2. Run typecheck, build, and tests:
   ```bash
   npm run typecheck
   npm run build
   npm test
   ```
3. Build a local `.vsix` package to test in VS Code:
   ```bash
   npm run package
   code --install-extension markreview-*.vsix --force
   ```

## Design Principles

Please keep these core principles in mind when proposing changes:
- **100% Local & Offline First**: Never introduce external CDN requests, telemetry, analytics, or bundled LLM API calls. MarkReview must remain safe for enterprise intranets and air-gapped research institutes.
- **Ultra-Lightweight & 60fps**: Keep the packaged `.vsix` lean and maintain block-level incremental DOM patching with zero full-document flickers.
- **Source-as-Truth & Zero Lock-In**: All annotations and verification cards must remain clean, readable, and cleanly strippable inside plain `.md` files.
- **Tests Required**: Add or update unit tests in `test/` for any codec, parser, prompt, or rendering change.

## Submitting Pull Requests

1. Fork the repository and create a feature/fix branch from `main`.
2. Ensure `npm run typecheck && npm run build && npm test` passes with zero errors.
3. Keep pull requests focused and include before/after screenshots for UI changes.

## License & Attribution

By contributing to MarkReview, you agree that your contributions will be licensed under the **[MIT License](./LICENSE)**. Please respect original authorship and preserve copyright notices when forking or redistributing.
