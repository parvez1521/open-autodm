# Contributing to open-autoDM

Thanks for helping improve open-autoDM. Contributions can include bug reports, documentation, tests, accessibility improvements, and integrations.

## Before you start

- Read the README and the self-hosting guide in docs/SELF_HOSTING.md.
- For larger changes, open a discussion or issue first so we can agree on the approach.
- Never include real Instagram credentials, Meta app secrets, Supabase keys, customer data, or production logs in issues or pull requests.
- Do not test against accounts or data you do not own or have explicit permission to use.

## Good first contributions

- Improve setup instructions and troubleshooting steps.
- Add tests for existing behavior or edge cases.
- Improve error messages, accessibility, and UI consistency.
- Fix a clearly reproducible bug.
- Add an integration only after discussing the API and security implications.

## Local development

1. Fork the repository and clone your fork.
2. Install the supported Node.js LTS version and dependencies with npm install.
3. Copy .env.example to .env and use a dedicated development Supabase project.
4. Never point local experiments at a production database.
5. Run npm run typecheck, npm test, and npm run build before submitting.

The application uses Next.js and Supabase. Some end-to-end flows require a configured Meta developer app and a test Instagram professional account. Do not put credentials in source control.

## Pull request checklist

- [ ] The change solves one focused problem.
- [ ] I have explained the motivation and user-visible impact.
- [ ] I have added or updated tests where appropriate.
- [ ] Typecheck, tests, and build pass locally, or I have explained what I could not run.
- [ ] I have updated relevant documentation.
- [ ] I have not committed secrets, tokens, personal data, or generated build output.
- [ ] I have considered Meta platform policies and the official API behavior.

## Code and review expectations

- Keep pull requests focused and reasonably small.
- Explain any database migration and whether it is backward compatible.
- Do not silently change API behavior, rate limits, messaging flows, or security controls.
- A maintainer may request changes, tests, or clarification before merging.
- Opening a pull request does not guarantee acceptance or a bounty.

## Community standards

Be respectful, constructive, and welcoming. Harassment, discrimination, spam, and sharing private information are not acceptable. See CODE_OF_CONDUCT.md when available.

## Rewards

Unless a specific bounty is published with written eligibility, scope, amount, and acceptance criteria, contributions are voluntary and unpaid. Do not begin paid-bounty work based on an informal comment.