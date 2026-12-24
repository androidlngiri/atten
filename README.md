# ATTEN

Attendance tracking for Nepali organizations. Employees scan a QR code at their
work location, and every punch is stamped with the server time and the distance
from the location. Times are always Asia/Kathmandu.

Live site: <https://atten-ten.vercel.app>

## First run

The app stores no demo data. A fresh database has no accounts, so the first step
is to claim the platform:

1. Open `/setup`.
2. Type your name and your 10 digit mobile number. The country code +977 is
   added for you.
3. Enter the 6 digit code you get by SMS.

That phone becomes the platform owner and can open `/superadmin` to create
organizations. Each organization gets its first admin phone, and that admin
signs in at `/login` to add branches, work locations, shifts and employees.

After one owner exists, `/setup` closes itself.

## Phone numbers

Every phone field takes 10 digits, for example `9812345678`. The server stores
`+9779812345678`. Only Nepali mobiles starting with 9 are accepted.

## Sign in

Open `/login`, type the 10 digit number, then the 6 digit code from the SMS.
There is no password.

## Environment

| Name | Use |
| --- | --- |
| `DATABASE_URL` | Postgres connection string (Supabase). Local dev falls back to SQLite when it is empty. |
| `AAKASH_SMS_AUTH_TOKEN` | Aakash SMS token. Login codes are sent only through Aakash; there is no mock sender. |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key. |

## Local development

```bash
npm run dev
```

Without `DATABASE_URL` the app uses `data/atten.db` (SQLite).

## Tests

```bash
npm run test:unit
npm run test:integration
```

## Deploy

The Vercel project is connected to this repository. A push to `main` builds and
publishes production. Pull requests get their own preview URL.
