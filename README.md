# Rent Manager

![React](https://img.shields.io/badge/React-BBFF39?style=flat-square) ![TypeScript](https://img.shields.io/badge/TypeScript-151815?style=flat-square) ![Vite](https://img.shields.io/badge/Vite-151815?style=flat-square) ![Property management](https://img.shields.io/badge/Property%20management-151815?style=flat-square)

Compare owner and tenant views of rent payments, electricity charges and receipts in a React dashboard.

## Follow a rent payment

1. Open the owner dashboard with `sample-only` and inspect the room and payment lists.
2. Switch to the tenant view with `01000000001` and PIN `1234`.
3. Compare the tenant’s payment history with the electricity charges shown separately.

> [!NOTE]
> The public role selectors use fictional records. Changes can reset between sessions. No live database, spreadsheet sync or notification service is connected.

## Run locally

Use Node.js 22.13+ or 24 and npm. From the repository root, run

```bash
npm ci --legacy-peer-deps
npm run dev
```

Open the URL printed in the terminal. Run `npm run build` to create a production build.

## Explore the code

- [Owner views](./src/pages/owner)
- [Receipt generator](./src/utils/generateReceipt.ts)

---

[More projects by Mohit](https://github.com/mohitdevbd?tab=repositories)
