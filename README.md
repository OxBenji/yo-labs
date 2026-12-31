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
