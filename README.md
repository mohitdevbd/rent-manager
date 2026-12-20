# Rent Manager

![React](https://img.shields.io/badge/React-BBFF39?style=flat-square) ![TypeScript](https://img.shields.io/badge/TypeScript-151815?style=flat-square) ![Vite](https://img.shields.io/badge/Vite-151815?style=flat-square) ![Property management](https://img.shields.io/badge/Property%20management-151815?style=flat-square)

Compare owner and tenant views of rent payments, electricity charges and receipts in a React dashboard.

[**Live preview ↗**](https://mohitdevbd.github.io/mohitdevbd/rent-manager/) &nbsp; · &nbsp; [**Case study**](https://mohitdevbd.github.io/mohitdevbd/rent-manager/case/) &nbsp; · &nbsp; [All projects](https://mohitdevbd.github.io/mohitdevbd/)

[![Rent Manager — desktop and mobile screenshots](https://raw.githubusercontent.com/mohitdevbd/mohitdevbd/47fb55887fa94fe7d5e511b644cbcfc7dd968c1a/docs/screens/rent-manager.jpg)](https://mohitdevbd.github.io/mohitdevbd/rent-manager/)

## Case study · Separating rent from electricity charges

**The challenge**  
When a tenant questions a balance, the owner needs to distinguish rent received from utilities charged for the same room.

**Design decisions**  
I split the interface into owner and tenant views and gave electricity its own history. A receipt can be reviewed separately from the room list.

**What you can verify**  
Open the owner view, inspect a payment and switch to the sample tenant. The two views show how the same question can be answered without exposing the full room list in the tenant interface.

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
