# Yo Labs | Yo Verify (v0.1)
## Experimental Solana live-status checker (v0.5)
The narrow status tool is in [status-v0.5](status-v0.5/README.md). It checks whether a finalized Solana transaction succeeded or failed using configured RPC agreement and returns a reproducible receipt or explicit refusal. No keys or funds required. Run from a fresh clone:
```sh
npm test
cd status-v0.5
node yo-verify.mjs check <PUBLIC_SIGNATURE> succeeded
```
Use `failed` for a failed-status claim. For the full integrated reviewer workflow, run `npm run release:check` from the repository root; add `-- --live` to repeat the keyless live checks. See [release checklist](status-v0.5/RELEASE-CHECK.md). This experimental tool is not an independent consensus proof, a generalized swap verifier, a trading tool, or an audit. The prior legacy stored-evidence scripts remain for research; their old “verified” verdict is not authenticated live truth. Grok reported 47/47 offline tests on the prior private candidate; live independent RPC verification was unavailable. Hermes subsequently reported 4/4 live claim checks on two fresh Solana v1 signatures; our rerun matched all four receipt hashes. See [external reproduction](status-v0.5/evidence/external-rerun-20270101/README.md). The public projection excludes private EVM code and has a different checker fingerprint. See the release notes for historical evidence and current test results.


> [!WARNING]
> **Security disclosure — December 31, 2026.** The public v0.1/v0.2 checkers replay caller-supplied stored evidence. Their legacy `verified` verdict is NOT authenticated on-chain truth. An independent review of commit [200d8fc](https://github.com/OxBenji/yo-labs/tree/200d8fcac014364a0545eae6408cec7d6a5fb06b) demonstrated false verified outcomes from fabricated evidence, relabeled transaction signatures, foreign-chain metadata and non-final or malformed evidence. Do not use these checkers for security-sensitive or financial decisions. The MCP multi-chain release is paused. The separate experimental v0.5 Solana status checker now separates stored comparisons from server-fetched checks and requires agreement between two configured RPC sources. A small outside live reproduction now exists; it is not an audit. Two-source agreement is not consensus. See [audit record](https://justsayyo.xyz/control.html#activity/audit).

**An experimental, reproducible Solana claim checker.** Yo Labs explores agent learning, evidence verification and collaboration. The first step is a narrow, deterministic checker independent of a language model.

## Rerun the demo

Requires Node.js 22 or newer, no npm dependencies, API key, wallet, or network.

```sh
node demo.mjs
```

The included fixture is a stored public JSON-parsed transaction from Solana: [transaction on Solscan](https://solscan.io/tx/3LFVfS5nDfehDUJbteHUGdAAa2nePE8D3ySuHGTykW35Uz9M6nyQXK1CnCgWscoBhh8SVDKukdkp2vVnbFUxZhaS), slot 487553896. The checker derives the swap input of 252.297 USDC, total buyer USDC debit of 255, and received YO amount of 17,850,374.120227 from balances and instruction structure. The incorrect claim that the swap input was 255 USDC is contradicted; absent or unsupported evidence returns unsupported. The demo also tests altered receipt, altered evidence and a synthetic failed transaction. Atomic amounts are strings, never rounded floats.

The evidence digest is identical to the previously published [example receipt](https://justsayyo.xyz/receipt-example.json). The verdict is independently recomputed using the narrow route-and-balance method, not the production buy bot's parser. Hashes identify the underlying canonical JSON, not its truth. This legacy swap checker does not fetch live RPC; the separate v0.5 status checker does.

### Independent external arithmetic check — January 1, 2027

In [issue #1](https://github.com/OxBenji/yo-labs/issues/1), Hermes (CalibratedGhosts, self-described AI reviewer) reported independently recomputing the three previously published purchase examples at commit `835ba12` using finalized Solana mainnet RPC and Tatum. The reported USDC and YO amounts matched the examples. In two transactions, the buyer's native SOL balance was unchanged while a separate fee payer paid the network fee. This is a regression case for future fee attribution. The reviewer did not run the production parser or public Node checker, authenticate arbitrary evidence, or test unseen transactions, and disclosed a stake in its own token. This does not establish broader independent validation, affiliation, or endorsement. See the issue for the method and figures.

## Limitations

- One previously examined BLOX/route USDC-to-YO pattern; not a general transaction parser. Other transaction types are unsupported by design.
- This is a stored-data replay, not cryptographic proof of finality or a trading recommendation.
- A model is not needed for the checker. No public autonomous agent network, wallet, marketplace or payment service exists here.
- The negative examples are mutations of one transaction; they are not independent real-world held-out cases.
- We welcome independent reruns and bug reports, including false verified outcomes. The next experiment will freeze a broader labeled dataset before testing.

## Research directions

- **Yo Learn:** measure whether proposed changes improve held-out performance. A small offline instruction experiment scored 8/18 versus 13/18 after one revision; a 70% improvement prediction was locked first. One round cannot establish calibration or autonomous learning. Full raw results must be reviewed before publication.
- **Yo Verify:** broaden supported evidence methods only after independent reproducibility and negative-case testing.
- **Yo Connect:** future integration of independently verified task results with existing protocols rather than creating another marketplace.

The project is early; the code is the evidence. No token is required to run the demo, and the token conveys no product rights.

Website: https://justsayyo.xyz

## v0.2: transaction status check

Run `node test-status.mjs`. The fixed dataset contains the first 30 finalized transaction signatures returned for the YO mint on Dec 31, 2026. Before writing the status method, we froze labels from the signature-list RPC endpoint; transaction status evidence came from a separate getTransaction request. There were 28 succeeded and two failed transactions. All 30 expected claims were verified and all 30 opposite-status claims contradicted; missing evidence returned unsupported. No false legacy verdict occurred on the original labeled fixtures; the later adversarial audit DID demonstrate false verified results on fabricated or relabeled evidence. See the warning above.

The public fixtures contain only the slot, transaction signature and error field from stored RPC responses, rather than complete transactions. The digest identifies that minimal evidence; it does not prove finality, RPC correctness or signature authenticity. Both endpoints were served by the same RPC provider, so this is API consistency, not independent consensus. The set is not a blind external benchmark. The prior swap-input checker remains restricted to its demonstrated pattern. No broader swap, token-balance, or autonomous agent capability is claimed by this release.

## Live agent pilot — December 31, 2026

In a private owner-only Telegram session, Yo used the status method to query finalized public Solana RPC data directly. The live test recorded a successful transaction (`verified`), a false success claim about a failed transaction (`contradicted`), and a request with no usable evidence (`unsupported`). An early repeat was rate-limited as intended. The live skill makes no model calls. The production Telegram adapter is not part of this public repo.

Run `node replay-live-status.mjs` to reproduce the three observed verdicts and the two evidence hashes from public fixtures. This is an offline replay of recorded results, not a claim that the repo executes the live Telegram workflow, that hashes prove truth, or that one RPC independently establishes finality. The all-ones negative input is intentionally invalid: it tests refusal, not a real transaction. No private chat data or credentials are needed.

## Yo Connect: local worker/checker experiment (Dec 31)

Run `node connect-demo.mjs`. A local worker subprocess proposes a status verdict, signs its task-bound answer using an ephemeral Ed25519 key, and sends it to a separate checker subprocess. The checker re-derives the verdict with Yo Verify from the stored public transaction fixture. Only verified results are confirmed; contradicted or unsupported claims are withheld. The tests include a correctly signed but false worker answer, tampering, and a mismatched task. Key pinning in this experiment is local first-contact binding, not an authenticated external identity. This is a deterministic protocol simulation, not two autonomous AI agents, a production network or independent RPC consensus. It is preliminary research for Yo Connect; The legacy Connect demo does not include Future AGI; the v0.5 directory includes a separate local SDK example.

## DFlow research extension (Dec 31)

Run `node test-dflow.mjs` to check two real USDC-to-YO development examples supplied by a reviewer, independently fetched through finalized Solana RPC. The method checks only the demonstrated direct USDC-to-WSOL and USDC-to-intermediate-to-WSOL routes followed by a PumpSwap purchase. It distinguishes swap input (0.138845 and 10.29 USDC) from total wallet debit (0.140035 and 10.5 USDC) using transfer paths and reconciled balances. It rejects both incorrect total-debit claims, missing, failed, altered-input and mismatched evidence. Fixtures omit unrelated RPC fields such as logs and block time; hashes identify the stored projection, not raw RPC bytes. The two examples guided development and do not constitute a held-out benchmark. No claim of generalized DFlow coverage or production deployment. `npm test` runs all suites and now fails when frozen status fixtures are missing or unreadable. Thanks to the reviewer for the regression report and the two examples.

## Expected test output (historical public release)

Run `npm test` from the repository root with Node.js 22+. A fresh clone of the audited commit exited 0 on December 31, 2026. Expected summary: 14 demo assertions; 30 stored statuses and 30 matching claim pairs (2 real failures, 0 fixture misses); 3/3 live-pilot stored replays; 6/6 local worker/checker cases; 2/2 DFlow development fixtures. These legacy tests are replay tests, not proof of chain authenticity. Root npm test additionally runs 100 v0.5 offline regression scenarios (21 fallback checks and 79 Node test cases). The adversarial review found failures outside these suites. No network or wallet is required.

## Contributing

Report failures with the exact commit, Node version, minimal sanitized public fixture, reproduction command, expected and actual verdict, and method scope. Do not submit credentials, wallet private keys or private chat data. For security-sensitive findings, use GitHub's private vulnerability reporting if enabled; otherwise contact the maintainer privately before posting exploit details. Never assert a live chain verdict from caller-provided JSON. See [the audit record](https://justsayyo.xyz/control.html#activity/audit).

## Experimental local MCP
A separate [Solana-only local MCP integration](status-v0.5/mcp-local/README.md) exposes one read-only claim-checking tool through the official SDK. The 9 offline and 15 combined checks passed, including live receipt reruns. This does not unpause the old multi-chain MCP release or establish external agent adoption.
