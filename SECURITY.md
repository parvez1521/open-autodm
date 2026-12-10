# Security Policy

Security reports help protect self-hosters and the people whose Instagram accounts they connect.

## Reporting a vulnerability

Please do not publish exploitable vulnerabilities, credentials, tokens, personal data, or detailed attack steps in a public issue.

Use GitHub's private vulnerability reporting feature for this repository if it is enabled. If private reporting is not available, contact the repository maintainers privately through a verified channel listed on the repository owner's GitHub profile and ask for a secure reporting route. Do not send secrets in a public discussion.

Include, where safe:
- A concise description and affected component.
- The impact and realistic attack scenario.
- Reproduction steps using a local or test environment.
- Any suggested mitigation.

Please allow maintainers reasonable time to investigate and coordinate a fix before public disclosure.

## Scope and safe harbor

- Test only systems and accounts you own or have explicit authorization to assess.
- Do not access, modify, or retain other users' data.
- Do not perform denial-of-service, spam, or destructive testing.
- Stop and report immediately if you encounter real user data or credentials.

## Secret handling

Never commit .env files, Supabase service-role keys, Meta app secrets, Instagram access tokens, encryption keys, cron secrets, webhook payloads containing personal data, or production database exports.

If a secret is exposed, revoke or rotate it immediately. Removing it from the latest commit is not sufficient because it may remain in Git history or logs.

## Platform security

This project integrates with Meta's official APIs. Report suspected authorization bypasses, webhook signature validation flaws, token-handling issues, rate-limit bypasses, and cross-account data access risks privately.