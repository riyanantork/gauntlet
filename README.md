# Gauntlet

A bounty competition platform where anyone can host a task with a funded USDC prize pool, makers enter with their work, and winners are paid onchain. Prize pools are locked in an escrow contract on Arc Testnet before a bounty opens.

Built with [Arc Studio](https://studio.arc.io)

## What you can do

- Browse every bounty with search, filters (category, stage, prize range, deadline) and sorting by prize, deadline or entries. Countdowns tick from each bounty's own deadline.
- Create a bounty: describe the task, set the prize, choose 1 to 10 paid places, pick a deadline, and fund the pool into escrow.
- Submit an entry with links, files and a note to the judges, and track its status.
- Score entries as a host, publish results and pay the winners.
- View maker profiles with earnings per bounty, and a results archive where onchain payouts link to their transactions.

Bounties move through four stages: Open, Closing Soon (final 24 hours), Judging (entries locked) and Completed (final leaderboard and payouts). Featured bounties are included so the app always has content; bounties you create are held by the escrow contract.

## Tech stack

- React 18, Vite, TypeScript, Tailwind CSS
- wagmi and viem for wallet and contract access
- Solidity 0.8.28 and Foundry for the escrow contract in `contracts/`
- Arc Testnet, USDC

## Development

Prerequisites: [Bun](https://bun.sh) and [Foundry](https://getfoundry.sh).

```bash
bun install
bun run dev
```

Other commands:

```bash
bun run check            # lint and typecheck
bun run contracts:build  # compile contracts
bun run contracts:test   # run contract tests
```

### Environment variables

- `VITE_ESCROW_ADDRESS`: address of the deployed escrow contract on Arc Testnet.
- `RPC_PROXY_BASE_URL`, `RPC_PROXY_TOKEN`, `RPC_PROXY_CHAINS`: provisioned by Arc Studio for backend RPC access. Optional outside Arc Studio, and not used by the browser app.
