# [App Name]

> Built with Arc Studio - money-powered apps in minutes

This is the **project memory** - what Arc Studio remembers about building this app. It helps future agents (or humans) understand and extend the project.

---

## What This App Does

[Brief description of what the app does and its primary use case]

## Tech Stack

- Frontend: React 18, Vite, TypeScript, Tailwind CSS
- Web3: wagmi v2, viem v2, ConnectKit
- Contracts: Solidity 0.8.28 + Foundry. Sources in `contracts/`, unit tests in `contracts/test/*.t.sol`. Build with `bun run contracts:build` (`forge build`), test with `bun run contracts:test` (`forge test`).
- Wallet: injected (MetaMask, etc.)
- Chain: Arc Testnet (Chain ID: 5042002, imported from `viem/chains`)
- Token: USDC (6 decimals) (Address: 0x3600000000000000000000000000000000000000, Chain: Arc Testnet)
- Toasts: Sonner

## Deployed contracts

- GauntletEscrow (Arc Testnet): 0xa3313bd9e50cf41e26207da8a64b3e8df3aa9f63. Address is read from `VITE_ESCROW_ADDRESS`. Constructor: USDC address, owner (platform deployer wallet). Platform fee is 0 bps at launch with no treasury set; `setFee` is owner only and requires a treasury address.
- Known accepted risk: junk entries from many wallets can use up the 250-entry lifetime cap on a bounty (hosts can remove spam before the deadline).

## Key Files

- `src/lib/escrow.ts` - escrow address, metadata and entry encoding, payout splits, friendly errors
- `src/hooks/data.ts` - onchain reads (bounties, entries, payouts, balance); `src/hooks/useEscrow.ts` - writes
- `src/data/sample.ts` - sample bounties (not backed by real escrow)

- `src/App.tsx` - Main application logic
- `src/components/` - UI components
- `src/config.ts` - wagmi config (chains, connectors, transports)

## Share links

- Starter apps already ship `getShareBase`, `buildShareLink` and `installShareSync` in `src/lib/share.ts`; import them instead of rewriting them.
- Keep shareable state in the URL path or query, not in the `#fragment`.
- Never put a secret (private key, claim secret, seed phrase, session token, API key) in the URL path or query, encoded or not: every in-app path and query is mirrored to the visitor's studio.arc.io address bar and browser history and reaches servers. A bearer claim secret goes only in the `#fragment` appended to the share link (`` `${await buildShareLink('/claim')}#${secret}` ``) and is read from `location.hash` on load. A link to the app's own share URL shown inside the app must be copy-only or open in a new tab with `target="_blank" rel="noopener noreferrer"`.
- Build every link a user copies or sends with `buildShareLink()` from `src/lib/share.ts`.
- Keep the `installShareSync()` call in `src/main.tsx` when editing it; it keeps the Studio address bar in step with in-app navigation.
- Navigate inside the app with relative links.

## To Run

```bash
bun install
bun run dev
```
- Previous deployment (superseded, unused): 0x63d3aca5fa9a2ca1d815a926088abb2687f33cc8. The current contract adds slot-freeing removals (no lifetime cap), `getEntriesPage` and `getActiveEntryIds`. Tests: `forge test` (102 passing). The contract has no pause mechanism.
