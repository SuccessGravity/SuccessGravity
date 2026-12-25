# Our own form endpoint (Cloudflare Worker)

Replaces Formspree: no monthly limit. `POST https://successgravity.com/api/forms/successgravity` saves the submission in D1 (`sg-forms`), then emails the owner (`NOTIFY_TO`). Reply goes to the person who submitted.

Used by three places on the site: the form on `/submit-tool/`, the newsletter signup (`assets/site.js`) and tool requests in My Stack (`assets/stack.js`).

- **Saved first, emailed second.** If an email fails, the row stays with `emailed_at` empty and `/api/forms/run` resends it (GitHub Actions calls that every few hours: `.github/workflows/forms-run.yml`).
- **Spam:** submissions are accepted only from our own site, at most 5 per visitor in 10 minutes, and ones that fill the hidden `_gotcha` field are stored as `status = 'spam'` without an email.
- **Free:** Cloudflare doesn't charge for or count emails to a *verified destination address* of the account. Emailing anyone else (an auto-reply) needs Workers Paid.

## Setup

1. Cloudflare → Email → verify the owner's address as a destination address and set it as the Worker variable `NOTIFY_TO`; onboard `successgravity.com` for sending (or have Email Routing on for it).
2. `npx wrangler d1 create sg-forms`, put the id in `wrangler.toml`, then `npx wrangler d1 execute sg-forms --remote --file schema.sql`.
3. `npx wrangler deploy`, or paste `worker.js` and `newsletter.js` into the Worker's editor in the dashboard. Merging to main does **not** deploy it.

## See submissions

Cloudflare → Storage & databases → D1 → `sg-forms` → Console:

```sql
SELECT id, created_at, form_type, email, fields FROM submissions WHERE status = 'new' ORDER BY id DESC LIMIT 50;
SELECT email, created_at, status, last_issue, last_error FROM subscribers;  -- newsletter list
```

## The Monday Price Watch email

`newsletter.js` builds it from `data/price-changes.json` and `data/tools.json` and sends it on Mondays from 15:00 UTC, once per subscriber, with an unsubscribe link. A signup counts only after its owner clicks the confirmation email (`pending` → `active`). It stays off until the Worker has `POSTAL_ADDRESS` (required by CAN-SPAM) and `SENDGRID_API_KEY` (secret; `successgravity.com` must be an authenticated sender there).

## Another site

Add a line to `FORMS` in `worker.js` (label, to, from, origins), add that domain's route to `wrangler.toml`, deploy, and point the form at `/api/forms/<name>`.
