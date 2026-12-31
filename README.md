# Yo Labs | Yo Verify (v0.1)

**An experimental, reproducible Solana claim checker.** Yo Labs explores agent learning, evidence verification and collaboration. The first step is a narrow, deterministic checker independent of a language model.

## Rerun the demo

Requires Node.js 22 or newer, no npm dependencies, API key, wallet, or network.

```sh
node demo.mjs
```

The included fixture is a stored public JSON-parsed transaction from Solana: [transaction on Solscan](https://solscan.io/tx/3LFVfS5nDfehDUJbteHUGdAAa2nePE8D3ySuHGTykW35Uz9M6nyQXK1CnCgWscoBhh8SVDKukdkp2vVnbFUxZhaS), slot 487553896. The checker derives the swap input of 252.297 USDC, total buyer USDC debit of 255, and received YO amount of 17,850,374.120227 from balances and instruction structure. The incorrect claim that the swap input was 255 USDC is contradicted; absent or unsupported evidence returns unsupported. The demo also tests altered receipt, altered evidence and a synthetic failed transaction. Atomic amounts are strings, never rounded floats.

The evidence digest is identical to the previously published [example receipt](https://justsayyo.xyz/receipt-example.json). The verdict is independently recomputed using the narrow route-and-balance method, not the production buy bot's parser. Hashes identify the underlying canonical JSON, not its truth. There is no live RPC fetch in this release, and no independent external rerun has been observed.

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

Run `node test-status.mjs`. The fixed dataset contains the first 30 finalized transaction signatures returned for the YO mint on Dec 31, 2026. Before writing the status method, we froze labels from the signature-list RPC endpoint; transaction status evidence came from a separate getTransaction request. There were 28 succeeded and two failed transactions. All 30 expected claims were verified and all 30 opposite-status claims contradicted; missing evidence returned unsupported. No false verified result occurred in this small test.

The public fixtures contain only the slot, transaction signature and error field from stored RPC responses, rather than complete transactions. The digest identifies that minimal evidence; it does not prove finality, RPC correctness or signature authenticity. Both endpoints were served by the same RPC provider, so this is API consistency, not independent consensus. The set is not a blind external benchmark. The prior swap-input checker remains restricted to its demonstrated pattern. No broader swap, token-balance, or autonomous agent capability is claimed by this release.

## Live agent pilot — December 31, 2026

In a private owner-only Telegram session, Yo used the status method to query finalized public Solana RPC data directly. The live test recorded a successful transaction (`verified`), a false success claim about a failed transaction (`contradicted`), and a request with no usable evidence (`unsupported`). An early repeat was rate-limited as intended. The live skill makes no model calls. The production Telegram adapter is not part of this public repo.

Run `node replay-live-status.mjs` to reproduce the three observed verdicts and the two evidence hashes from public fixtures. This is an offline replay of recorded results, not a claim that the repo executes the live Telegram workflow, that hashes prove truth, or that one RPC independently establishes finality. The all-ones negative input is intentionally invalid: it tests refusal, not a real transaction. No private chat data or credentials are needed.

## Yo Connect: local worker/checker experiment (Dec 31)

Run `node connect-demo.mjs`. A local worker subprocess proposes a status verdict, signs its task-bound answer using an ephemeral Ed25519 key, and sends it to a separate checker subprocess. The checker re-derives the verdict with Yo Verify from the stored public transaction fixture. Only verified results are confirmed; contradicted or unsupported claims are withheld. The tests include a correctly signed but false worker answer, tampering, and a mismatched task. Key pinning in this experiment is local first-contact binding, not an authenticated external identity. This is a deterministic protocol simulation, not two autonomous AI agents, a production network or independent RPC consensus. It is preliminary research for Yo Connect; Future AGI integration is not yet included.

## DFlow research extension (Dec 31)

Run `node test-dflow.mjs` to check two real USDC-to-YO development examples supplied by a reviewer, independently fetched through finalized Solana RPC. The method checks only the demonstrated direct USDC-to-WSOL and USDC-to-intermediate-to-WSOL routes followed by a PumpSwap purchase. It distinguishes swap input (0.138845 and 10.29 USDC) from total wallet debit (0.140035 and 10.5 USDC) using transfer paths and reconciled balances. It rejects both incorrect total-debit claims, missing, failed, altered-input and mismatched evidence. Fixtures omit unrelated RPC fields such as logs and block time; hashes identify the stored projection, not raw RPC bytes. The two examples guided development and do not constitute a held-out benchmark. No claim of generalized DFlow coverage or production deployment. `npm test` runs all suites and now fails when frozen status fixtures are missing or unreadable. Thanks to the reviewer for the regression report and the two examples.