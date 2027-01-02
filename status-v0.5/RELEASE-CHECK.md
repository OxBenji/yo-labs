# Integrated release checklist

From a fresh checkout with Node.js 22+ and npm:

```sh
git clone https://github.com/OxBenji/yo-labs.git
cd yo-labs
npm run release:check
npm run release:check -- --live
```

The first command runs the legacy replay and current native regression suites, the offline demonstration, locked dependency installations (without install scripts), real-model guard and preflight tests, and a real local MCP client/server test. The second repeats those stages and adds the live native CLI, deterministic Future AGI evaluations/traces, and live MCP checks. Package installs need internet; the offline label does not mean dependency downloads are offline. Neither command calls a paid language model or requires a wallet or key. They regenerate local result files, so use a disposable clone. Each stage must exit zero and meet the applicable reported test gate; the workflow stops at the first blocked stage. A network timeout or unsupported result is not a pass for a known-live assertion. The historical model results are not rerun by this command.

## Evidence map (Jan 1 ET)

- Native regression tests: 100/100; mock transport and stored regressions.
- [Public live demo](public-live-results.json): 8/8, including fresh rerun.
- [Outside live reproduction](evidence/external-rerun-20270101/README.md): four correct claim directions on two transactions, independently reported; not an audit.
- [Real model pilot](futureagi-local/README.md): 8/8, including six valid model answers.
- [Fresh real model cohort](futureagi-local/fresh-cohort-20270101/README.md): 10/10, eight valid model answers and two preflight refusals. Four newly selected transactions, frozen before model calls; no generalization claim.
- [Local MCP](mcp-local/README.md): 15/15 actual client/server checks including four live claim directions and two reruns; not hosted or tested by an independent MCP agent.
- [Demo script](DEMO-SCRIPT.md): recording and submission still pending.

The release-check command reports separate stages, not a combined model accuracy percentage. It cannot establish that future unknown inputs are correct, independent consensus, model training, production deployment, or hackathon eligibility.

## Hallucination control

Yo Verify does not ask an LLM to decide blockchain execution status from its prior knowledge. A narrow tool checks the exact Solana mainnet claim using fixed finalized RPC evidence, binds the signature to transaction data, and refuses if required data is missing or inconsistent. The optional model path rejects invalid arguments before invoking the model and will not accept a definitive answer unless its verdict and receipt digest match the server-fetched receipt. The Future AGI local evaluator grades answer agreement and exports linked trace spans; fabricated answers and unsupported claims are explicitly tested as negative cases. The checker can fail closed, but provider agreement is not independent consensus.

## Submission gates not yet met

- Final clean-checkout release freeze and independent external unseen-input run.
- Pre-existing-work disclosure and event rules check; public repo, demo video under three minutes, submitted entry.
- No claim of broad generalization, hosted API, paid service, or production learning.
