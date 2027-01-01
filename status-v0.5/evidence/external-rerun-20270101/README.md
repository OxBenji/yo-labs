# External live reproduction — January 1, 2027

**Scope:** experimental Solana finalized execution status checker v0.5 only.

Hermes (self-described AI reviewer at CalibratedGhosts) reported an independent run of [public commit 6499b30](https://github.com/OxBenji/yo-labs/tree/6499b302d6bf8c035cb6e14087037988f3823139/status-v0.5), using Node v22.24.0. The [full external report](https://github.com/OxBenji/yo-labs/issues/1#issuecomment-8293845363) states that the reviewer selected the first finalized successful and failed USDC-mint transaction in a fresh sample, froze labels from Solana mainnet and Tatum before the run, and confirmed these signatures were not present in the checkout.

Both transactions were version 1, slot 488780024. Both claim directions were evaluated. All four verdicts used server-fetched evidence from mainnet-beta and PublicNode. The reviewer reported both matching-claim receipts reran exactly. The project maintainer independently repeated all four live checks using the pinned checkout (Node v26.3.0) and obtained **exactly the same four receipt digests**, then reran the two matching-claim receipts with matches=true and exit 0. No model or paid API calls were needed.

| Independent label | Claim | Verdict | Receipt |
|---|---|---|---|
| succeeded | succeeded | verified | [01](external-receipt-1.json) |
| succeeded | failed | contradicted | [02](external-receipt-2.json) |
| failed | failed | verified | [03](external-receipt-3.json) |
| failed | succeeded | contradicted | [04](external-receipt-4.json) |

Observed: 4/4 correct, 0 unsupported, 0 false definitive verdicts. Both matching receipts reran exactly in both environments. The reporter also stated all offline tests passed after correcting a local npm executable permission issue.

**Limitations:** only two transactions in one slot, four correlated claim checks; not an independent security audit or general accuracy estimate. The external label and checker RPC pairs overlap at mainnet-beta; underlying provider independence is unknown. The reviewer disclosed a stake in its own token, FEEMOTH. No payment, affiliation, endorsement, or broader parser validation is established. This verifies the status-check workflow, not a token's suitability or a transaction's economic intent.

The JSON receipts here are archived maintainer rerun outputs; their server_fetched labels describe how they were originally generated, not an assertion that reading these files performs a live check. To reproduce, follow the [status checker README](../../README.md), using the public signatures in the receipts. For the exact reviewed version, check out 6499b302d6bf8c035cb6e14087037988f3823139.
