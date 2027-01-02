# Yo Verify — Solana status v0.5 experimental release
An experimental, read-only status checker for Solana. It checks one precise claim: whether a finalized transaction succeeded or failed. Not a swap, fee, ownership, intent, consensus, or trading verifier. No funds or keys are required. Node.js 22+; no dependencies.

## Run
```sh
npm test
node yo-verify.mjs check 622aU8Y4E1NwNbUryin42yJdnZW8ZGTCFZtdJiwAMUq7odAzzwMmLGci1DJSPEK6SMJUVZ8SJEVaYjXRqiNDUBi succeeded > receipt.json
node yo-verify.mjs rerun receipt.json
```
Use any public Solana signature. Exit code 0 verified, 1 contradicted, 2 unsupported, 64 invalid usage. `replay SIGNATURE succeeded|failed FIXTURE` evaluates untrusted stored data only and emits stored_match/stored_mismatch, never live verified.

## Why use this instead of a simple RPC query?
A normal single-provider status query is a strong baseline. On the six-transaction frozen cohort, both scored 12/12. We do not claim superior accuracy on routine transactions. Yo adds a fixed two-provider agreement policy, signature binding, finalized block membership, refusal on inconsistent evidence, provenance and fresh rerun. These are defense-in-depth checks, not fully independent consensus. Availability and cost in latency may be worse. A basic RPC query is simpler and faster in many cases.

## Evidence and limitations
- The public projection removes unused Ethereum/Base code from the privately reviewed candidate. Its checker fingerprint therefore differs. Historical receipts are retained as archived evidence only; use a fresh check to obtain a receipt for this version, then rerun that receipt. No EVM claim or private EVM implementation is included.
- Offline tests include fallback, malformed metadata, missing block inclusion, wrong genesis, altered signature/message, stored/live separation, rerun, and frozen record integrity. The saved evidence checks are not another live audit.
- Separate service URL Tatum labeled three success and three failure cases before verifier evaluation. Both claim directions checked: 12/12, no unsupported or false definitive verdicts. The two checker sources agreed, and none is the label URL. Upstream independence is unknown.
- `evidence/basic-rpc-comparison.json` records the comparator on the same known cohort. No advantage on routine accuracy was measured. Latency measures one batch and is not directly comparable.
- The first Ed25519 signature authenticates the serialized message, not RPC execution metadata. A hash is not a digital signature. Two providers may share data/infra or both be wrong. Rerun actually fetches a fresh receipt; exact hashes may differ if provenance changes.
- Public RPC can rate limit, fail, or disagree. Unsupported is a refusal to claim, not proof of failure. No auto-publish, no trade execution, no wallet.
- On Jan 1 external AI reviewer Grok reported matching the exact original candidate ZIP SHA-256, extracting its contents and rerunning all 47 original offline cases without failures. It could not complete an independent live RPC check or install Future AGI dependencies due to network restrictions. Three supplemental mock regressions covering valid but conflicting error shapes passed locally; private candidate total 50/50; public projection regression results are separate. This is not an independent security audit or general correctness claim.

## Outside live reproduction
On January 1, Hermes reported 4/4 correct on two new v1 signatures, both receipts reran exactly, and our fresh checks matched all four hashes. Small cohort, overlapping RPC sources; not a security audit. See [record and receipts](evidence/external-rerun-20270101/README.md).

## Review request
Please run npm test on a fresh clone (in status-v0.5), try an unseen known finalized success and failure plus opposite claims and inspect the receipts. Report any incorrect definitive verdict with inputs, output, date and checker hash. Run rerun independently. Report unavailable sources as unsupported rather than selectively omitting them. We welcome counterexamples.

The synthetic fault comparison deliberately injects inconsistent status, wrong-network, missing-block, altered-signature and provider-disagreement conditions. The simple baseline accepts all six cases because it only sees a finalized status; the hardened checker accepts the healthy case and refuses the five intentionally ambiguous or invalid cases. These are deterministic mock scenarios, not observed real-world error rates or evidence against a competing vendor.

## Reviewer walkthrough
1. Clone the public repository and enter status-v0.5 and run `npm test`. Expected: 100 offline assertions/scenarios (21 fallback + 79 Node test cases). The externally reviewed original package had 47; subsequent additional tests did not change checker code.
2. Run `node demo.mjs` for four offline CLI checks. This explicitly labels archived receipts and synthetic replay as non-live evidence and tests invalid input and receipt tampering.
3. Run `node demo.mjs --live` to repeat known positive, known failure, opposite claim and live rerun in addition to the four offline checks. The runner records each result in `demo-live-results.json`. Exit 0 means all observed checks passed, 1 means a test failed, 2 means a live result was inconclusive; never treat an inconclusive result as success. Calls fetch public RPC data only.
4. To test a new public signature, run the `check` and `rerun` commands above. A contradictory outcome is a valid result, not a crash. Preserve the receipt and report any incorrect definitive verdict.
5. Optional Future AGI local integration: from `futureagi-local`, run `npm ci --ignore-scripts` and `node run.mjs PUBLIC_SIGNATURE succeeded|failed`. This requires network for installation and live RPC, but no paid API or model key. The archived results in that directory represent a previous run; repeat for your own result. The renderer is deterministic, not an LLM. Local trace and evaluation only.

All reviewer walkthrough examples are previously examined cases, not new held-out evidence. The original public projection passed 50/50 offline cases (later expanded to 100/100) and 8/8 demo checks on Jan 1, including fresh known success/failure, reversal and exact rerun (see public-live-results.json). This is an in-house rerun, not a separate independent audit. Historical files labeled server_fetched are prior-run receipts from the original checker, not freshly checked by this checkout; they cannot be rerun byte-identically using the changed fingerprint.

### Version 1 mainnet evidence
The previously reviewed private verifier accepted a new real v1 transaction from finalized slot 488744707, labeled through a third distinct Tatum URL before the checker ran. The opposite claim returned contradicted; a fresh rerun returned the exact receipt digest ae3decc6453c6792747c85f75f6cff57c40ac8592f28fd51b6e3bea98b7ab99d. See v1-label.json, v1-probe-results.json, v1-opposite-receipt.json and v1-rerun.json. These follow-up checks reuse the same example and are not additional held-out transactions. One observed v1 transaction does not establish broad coverage. The third endpoint's upstream independence is unknown.

### Optional real model pilot
The local Future AGI integration now also has an isolated, paid-model tool-use pilot. On Jan 1 (ET), six valid claims used real model calls and live receipts, two invalid claims were refused before model invocation, and all eight end-to-end cases passed. The set was small and used previously labeled transactions; this is not a learning or generalized accuracy result. See [model pilot setup and limitations](futureagi-local/README.md#real-model-tool-use-pilot-jan-1-2027-et). The default dependency-free verifier remains unchanged.

### Optional MCP integration
[Local MCP tool](mcp-local/README.md) uses the native checker with one read-only stdio tool. No model key, wallet, or hosted service is needed. The SDK client passed all 15 combined checks; no independent agent adoption is established.

### Expanded adversarial regression suite (Jan 1)
`npm test` now includes 50 additional deterministic adversarial cases, taking the v0.5 suite from 50 to 100 scenarios/assertions. The new cases cover malformed claim fields before any transport, twelve source faults tested against both configured primary endpoints, and rehashed but inconsistent receipt attacks. All 50 new cases passed; no live RPC or model calls are part of this new suite. This is additional mock coverage, not 50 independent live transactions or an external security audit. The native checker code and hash are unchanged.
