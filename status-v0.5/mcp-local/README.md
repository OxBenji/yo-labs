# Yo Verify local MCP integration (experimental)

An MCP client can discover and call a single read-only tool, `check_solana_status`, using the official Model Context Protocol TypeScript SDK over stdio. The tool calls the existing v0.5 Solana-only checker. It cannot trade, send transactions, access wallets, use arbitrary RPC endpoints, accept caller-supplied evidence, or verify swap amounts. No API key or account is required for the checker. A public signature is sent to the fixed public Solana RPC endpoints.

## Install and test (Node.js 22+)

```sh
cd status-v0.5/mcp-local
npm ci --ignore-scripts
npm test
npm run live
```

`npm test` launches the actual MCP server in a child process and discovers the tool with an SDK client; it exercises invalid signature, injected evidence, wrong chain, RPC override, invalid/missing status, oversized signature and absence of a transaction-sending tool. `npm run live` repeats these and checks both claim directions for a previously labeled success and failure, then recomputes both matching receipts independently. These are previously examined examples, not a new held-out dataset.

## Connect an MCP client

Use its local stdio server configuration, with `node` as command and the absolute path to `status-v0.5/mcp-local/server.mjs` as its only argument. Example configuration (edit the path to match your checkout):

```json
{"mcpServers":{"yo-verify":{"command":"node","args":["/absolute/path/yo-labs/status-v0.5/mcp-local/server.mjs"]}}}
```

Tool inputs: `transactionId` (public Solana signature) and `status` (`succeeded` or `failed`). Structured content is the native receipt. For invalid input the MCP call returns an error, never a definitive receipt. For an unavailable/disagreeing valid RPC claim, the native receipt says `unsupported`; the absence of evidence does not mean the transaction failed. Use `verified` only for a receipt that matches the exact claim, and `contradicted` only for a receipt that disagrees with it. Do not treat `contradicted` as confirmation. Receipts can be saved and rerun using the dependency-free CLI. The signatures, chain, finality, receipt digest and limitations are available to the consumer. The server limits itself to one concurrent live call and 20 live calls per process; restart is needed to reset the counter. This is not an authentication or hosting rate limit.

## Evidence

On January 1, 2027 ET, 9/9 offline client-server checks and 15/15 combined live/offline checks passed, including both receipt reruns. The installed SDK dependency tree reported zero known vulnerabilities from npm audit at test time. [Offline output](offline-results.json), [live output](live-results.json). Official SDK pinned to 1.32.3 and Zod to 4.6.7. No LLM calls. Tested using a separate SDK client, not an independently operated agent or third-party MCP app. Local experimental integration only; no hosted endpoint, marketplace, registry listing, cross-chain MCP, or payment service. The previously paused multi-chain MCP release remains paused. Two RPCs agreeing does not establish consensus or independent infrastructure. The dependency-free checker remains unchanged.
