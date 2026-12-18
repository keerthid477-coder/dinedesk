# DineDesk – Full Stack Task 2

This is a Next.js App Router + Node.js API + PostgreSQL starter project.

## Features
- Digital food menu and cart
- Demo order checkout (does NOT charge money)
- Table reservations and booking history
- Kitchen dashboard and order status updates
- Customer order tracking by order ID
- PostgreSQL persistence through API routes

## 1. Install dependencies
Run inside your existing Next.js project folder:

```bash
npm install pg
npm install -D @types/pg
```

If you are creating a new project, use a current Next.js App Router project with TypeScript.

## 2. Copy files
Copy the `app`, `lib`, and `database` folders from this package into your project.
Merge `package.json` dependencies if your existing package file already has other dependencies.
Do not delete your existing `package.json`, `tsconfig.json`, or Next.js config.

## 3. Create PostgreSQL database
In pgAdmin Query Tool or psql, run:

```sql
CREATE DATABASE dinedesk;
```

Connect to the `dinedesk` database and run the contents of `database/schema.sql`.

## 4. Configure environment
Create `.env.local` in the project root:

```env
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/dinedesk
```

Replace `YOUR_PASSWORD` with your PostgreSQL password. Do not commit `.env.local` to GitHub.

## 5. Run
```bash
npm run dev
```

Open http://localhost:3000

## Notes
- Payment is a demonstration only. No real UPI/card transaction is processed.
- This starter does not include user accounts, staff authentication, authorization, or production payment gateway integration. Add those before public deployment.
- The public order tracking endpoint uses an order ID for a classroom/demo project. For production, use an unguessable tracking token and protect customer information.
- API routes validate incoming data and calculate prices on the server using the menu in `lib/menu.ts`.
