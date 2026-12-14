# Perennis Prediction website

Members site for the Perennis bots. Next.js, Supabase sign-in, and the same
Supabase database the bot writes to.

- `predict.perennisfons.com`: home, picks (members), results (public), join and pay, account, admin
- `perennisfons.com`: the Perennis Fons company page (same app)

## How it works

- The bot saves each morning's boards in `board_legs` (`daily_picks`,
  `value_picks`, `prediction_day`, `goal_sequences_and_leads`,
  `excluded_goals`) and the SportyBet codes in `booking_codes`. The site
  reads those, so members see exactly what the PDF shows.
- Members sign up, pay by USDT or bank transfer, and submit the reference.
  You approve the payment on `/admin`, which adds the plan's days.
- The results page is public and lists every settled daily and value pick.

## Setup

1. Supabase > SQL Editor: run `supabase/schema.sql`.
2. Supabase > Authentication > URL Configuration: Site URL
   `https://predict.perennisfons.com`, and add
   `https://predict.perennisfons.com/auth/confirm` to Redirect URLs.
3. Supabase > Authentication > Email Templates: in "Confirm signup" and
   "Reset password", change the link to
   `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/join`
   (for reset: `type=recovery&next=/reset`). This lets people open the
   email on a different phone or browser.
4. Hostinger: deploy this repo as a Node.js web app (Next.js preset), Node
   22, build `npm run build`, start `npm start`. Add the variables from
   `.env.example`.
5. Sign up on the site, then in the SQL Editor make yourself admin (last
   lines of `schema.sql`). Set prices and payment details on `/admin`.

Supabase's built-in email is rate limited (a few emails an hour). Before
launch, add your own SMTP in Supabase > Authentication > SMTP Settings
(for example Hostinger's business email).

## Local run

```
cp .env.example .env.local   # fill it in
npm install
npm run dev
```
