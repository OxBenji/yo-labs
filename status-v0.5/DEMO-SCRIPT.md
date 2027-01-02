# Yo Verify — three-minute hackathon rehearsal
Recorded January 1, 2027 ET. Submission video is not yet recorded. This is a tested walkthrough of the public Solana-only CLI and deterministic Future AGI local integration, not a claim of a deployed autonomous model.

## Setup (before recording)
Use Node 22+ and a fresh clone. No wallet, API key or funds.
```sh
git clone https://github.com/OxBenji/yo-labs.git
cd yo-labs
npm run release:check -- --live
cd status-v0.5
node demo.mjs --live
cd futureagi-local
npm ci --ignore-scripts
node run.mjs 3RG2zbVtDY7LDDGu11cMm268tDnZZunWuKZcFckWCzJD2JQnCh8V9MQyNhGQsxKAHMUiRCLBmbtzoi5VDUj1PEN9 succeeded
```
The expected exit is zero from each command. Do not treat an unavailable RPC as success; state unsupported, show why, and label any saved example as archived. The live run can take longer than the video allotted; record the actual run and trim only wait time, clearly labelling time compression. No scripted fake outputs.

## On-screen storyboard and narration (under 3 minutes)
- **0:00–0:25 — Problem.** “AI agents can sound certain about a transaction without having checked it. We're building a narrow tool that makes an agent show the evidence or refuse to confirm a claim.” Show the Labs page and the public source. Scope: finalized Solana execution status.
- **0:25–1:05 — Verify.** Show the checker querying two configured sources. In status-v0.5 run the matching claim for the reviewer-selected signature above, display verdict verified, commitment finalized, signature, slot, evidence and receipt hashes. Show the failed transaction claim in the live demo output.
- **1:05–1:35 — Contradict and refuse.** Show the opposite claim and malformed signature from the actual demo. Explain that contradicted is a valid outcome, unsupported is uncertainty, and stored replay cannot establish live truth. Show the tampered-receipt rejection.
- **1:35–2:05 — Reproduce.** Show matching fresh receipt rerun, then the published outside reviewer report and archive. An outside AI reviewer selected two previously unused transactions and tested both claims: 4/4; both matching receipts reran exactly. The maintainer matched all four hashes. Not independent consensus, an audit, or broad accuracy.
- **2:05–2:40 — Evaluate and trace.** Show the actual Future AGI Agent Learning Kit local equals grades and traceAI parent/child spans in the run artifact. 4/4 deterministic local cases, false-answer negative control rejected, 12 linked spans. Separately show the public fresh real-model cohort: 10/10 end-to-end (eight live model cases plus two deterministic preflight refusals), 16 real requests, 42 linked spans. Show the dated artifact, not a live model call unless using an authorized key. Distinguish the two pipelines.
- **2:40–3:00 — Limits and next step.** 100/100 offline regression scenarios, live demonstration and external reproduction. An experimental local MCP client/server integration also passed 15/15. A single RPC also matched routine healthy cases; Yo adds explicit provenance, configured agreement, refusal and rerun. No generalized swaps, trading, AGI or paying customers claimed. Next: broader unseen testing and independent MCP integration.

## Rehearsal record
Fresh public clone at 6c6db322a1837f4d81e520002389d43bc2f0f6bd: root tests exit 0; live demo 8/8 (0 inconclusive); Future AGI local 4/4, false answer control rejected, 12 linked spans; zero paid model calls. Artifacts in [rehearsal evidence](evidence/hackathon-rehearsal-20270101/README.md). These are maintainer results on already examined cases, not fresh held-out generalization.

## Blocking gates before submission
- [x] Public source, fresh clone, offline regressions and live status demo.
- [x] Outside reproduction and public receipt archive.
- [x] Actual Future AGI local evals and trace SDK tested from fresh install.
- [x] Optional real model integrated into the public evaluated path; small frozen cohort passed, with archived raw outputs and linked traces.
- [ ] Freeze final commit, clean install and run judges' unseen-input workflow again.
- [ ] Record video within 3 minutes and provide reproducible README plus hallucination-control paragraph.
- [ ] Review event's submission requirements and submit with truthful pre-existing-work declaration.