export const NOTIFY_PLAN = `# Chain the Codex notify

The config.toml already has the Codex app's notify, and Codex accepts only one. Instead of giving up, the office runs a script that tells the office and then hands the same turn to the old command, without a shell.

## Steps

1. Create \`hooks/lib/codex-chain.mjs\`: builds the chained command and reads the previous one back
2. \`applyNotify\` chains a one-line notify; \`--remove\` gives the old command back
3. Create \`hooks/office-codex-notify.mjs\`: tells the office and runs the previous one at the same time
4. Tests for each part, seen to fail without the code
5. Guide in English and in Portuguese, and the changelog

## Risks

An update of the Codex app may write its notify again. Running the installer again is enough.`;

export const NOTIFY_PLAN_FIRST = `# Chain the Codex notify

Replace the Codex notify with the office's and tell the user in the installer.

## Steps

1. Write the office's notify to config.toml
2. Say so when there was another one`;

export const LANDING_PLAN = `# Pricing page of the company site

The pricing page has been missing from the menu since the theme changed. The plan rebuilds the page with the three plans and connects the menu again.

## Steps

1. Read \`src/pages/pricing.astro\` and the menu in \`src/components/Menu.astro\`
2. Create the table of plans with the data in \`content/plans.json\`
3. Bring the **Pricing** item back to the menu, in Portuguese and in English
4. Component tests for the table and the menu
5. Check it on a phone, below 720px

| Plan | Price | Who it is for |
| --- | --- | --- |
| Basic | $9 | people getting started |
| Team | $29 | small teams |
| Company | on request | who needs a contract |

## Out of scope

Changing the theme or the checkout. Design reference: [brand guide](https://example.com/brand).`;

export const LANDING_REVISION = `## Your request on the previous version

- [x] keep the prices in a single file
- [ ] review the text with the sales team`;
