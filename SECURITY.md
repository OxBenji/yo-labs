# Security policy

Yo Labs is experimental research software. The public v0.1/v0.2 Yo Verify code replays stored evidence and must not be used for financial or security-sensitive decisions. See the README security disclosure. The hardened multi-chain MCP candidate remains unpublished.

## Reporting a vulnerability

Use [privately report a vulnerability](https://github.com/OxBenji/yo-labs/security/advisories/new) rather than posting exploitable details in a public issue. Include the affected commit, a minimal sanitized reproduction, expected and observed behavior, and affected scope. Do not include secrets, wallet keys, private messages, or personal data. Test against your own local copy or an explicitly authorized test environment; do not probe production services.

## Release criteria

The following are release-review requirements, not a certification or a claim that all checks currently pass:

- Run the full regression suite and ensure missing fixtures and failing criteria cause nonzero exits.
- Review secret, dependency, and static-analysis scan results; resolve or explicitly defer findings with evidence and rationale. Unresolved critical/high-impact security issues block release.
- Verify that caller-supplied evidence cannot be mistaken for live chain verification; reject chain/network mismatches, malformed evidence and insufficient finality. Record evidence provenance and version.
- Run negative and fresh held-out tests after freezing changes; report false verified, contradicted and unsupported results separately. Zero observed false verified outcomes is a test gate, not a guarantee.
- For agent tools, test authorization, scope, prompt injection resistance, replay/duplicate actions, cancellation, safe failure and budget limits. No unrestricted filesystem or wallet authority.
- Before public desktop distribution, require an independent human security review, signed installation artifacts, documented permissions and a limited beta. Automated checks alone are insufficient.

No guarantee of vulnerability-free software or an external professional audit is implied by passing automated checks.
