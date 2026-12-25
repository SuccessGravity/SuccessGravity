// Success Gravity — our own form endpoint (Cloudflare Worker, no dependencies). Replaces Formspree.
//
//   POST /api/forms/<form>  → save to D1, then email the owner. Takes FormData, urlencoded or JSON.
//   /api/forms/run           → resend notifications that failed, and send the Monday email when it is due.
//                              Called by .github/workflows/forms-run.yml (the account's 5 free cron triggers are
//                              taken). Safe for anyone to call: it only does work that is due, once.
//
// The submission is saved BEFORE the email goes out: an email problem never loses one.
// Emails go only to a verified destination address, which Cloudflare sends for free.
// NOTIFY_TO (a Worker variable, not in this public repo) is where notifications go.
// To add a site or form, add a line to FORMS. Setup steps: README.md.

import { subscribe, manage, sendConfirmations, sendMonday } from './newsletter.js';

const FORMS = {
  successgravity: {
    label: 'Success Gravity',
    from: 'forms@successgravity.com',
    origins: ['https://successgravity.com', 'https://www.successgravity.com'],
    back: 'https://successgravity.com/',
  },
};
const MAX_BYTES = 50000, MAX_FIELDS = 40, MAX_VALUE = 5000;
const PER_IP = 5, WINDOW_MIN = 10; // submissions allowed per visitor per window
const MAX_TRIES = 200;
const FORGET_IP = "UPDATE submissions SET ip_hash = NULL WHERE ip_hash IS NOT NULL AND created_at < datetime('now','-1 day')";
const EMAIL_RE = /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/;
const oneLine = (s) => String(s).replace(/[\r\n\t]+/g, ' ').trim();

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/forms/unsubscribe') return manage(request, env, 'unsubscribe');
    if (url.pathname === '/api/forms/confirm') return manage(request, env, 'confirm');
    if (url.pathname === '/api/forms/run') {
      await due(env);
      return new Response('ok', { headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
    }
    const m = url.pathname.match(/^\/api\/forms\/([a-z0-9-]+)\/?$/);
    const form = m && Object.hasOwn(FORMS, m[1]) ? FORMS[m[1]] : null;
    if (!form) return reply(request, null, 404, 'Unknown form.');
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(request, form) });
    if (request.method !== 'POST') return reply(request, form, 405, 'This address only accepts form submissions.');
    // Browsers always send Origin on a POST; anything without a known one isn't our page
    if (!form.origins.includes(request.headers.get('Origin'))) return reply(request, form, 403, 'This form only works on our own site.');
    try {
      return await submit(request, env, form, m[1]);
    } catch (e) {
      console.error('submit failed', e && e.stack);
      return reply(request, form, 500, 'Something went wrong. Please try again.');
    }
  },
  async scheduled(event, env) { await due(env); },
};

async function due(env) {
  await env.DB.prepare(FORGET_IP).run();
  // Older than 2 minutes, so a submission being handled right now isn't emailed twice
  const { results } = await env.DB.prepare(
    "SELECT * FROM submissions WHERE status = 'new' AND emailed_at IS NULL AND tries < ? AND created_at < datetime('now','-2 minutes') ORDER BY id LIMIT 10"
  ).bind(MAX_TRIES).all();
  for (const row of results) {
    // At most one retry per submission every 30 minutes, however often this is called
    const claim = await env.DB.prepare("UPDATE submissions SET retry_at = datetime('now') WHERE id = ? AND emailed_at IS NULL AND (retry_at IS NULL OR retry_at < datetime('now','-30 minutes')) RETURNING id").bind(row.id).first();
    if (claim && FORMS[row.form]) await notify(env, FORMS[row.form], row);
  }
  await sendConfirmations(env);
  await sendMonday(env);
}

async function submit(request, env, form, name) {
  const body = await request.arrayBuffer();
  if (body.byteLength > MAX_BYTES) return reply(request, form, 413, 'That is too long to send.');
  const fields = await parse(request, body);
  if (!fields) return reply(request, form, 400, 'We could not read that submission.');
  const trap = fields._gotcha;
  const subject = oneLine(fields._subject || 'New submission').slice(0, 150);
  for (const k of Object.keys(fields)) if (k[0] === '_') delete fields[k];
  if (!Object.values(fields).some((v) => v.trim())) return reply(request, form, 400, 'The form is empty.');
  if (fields.email && !EMAIL_RE.test(fields.email.trim())) return reply(request, form, 422, 'Please enter a valid email address.');

  // A hashed IP is kept for one day, only to slow down floods
  const ip = await hash((request.headers.get('CF-Connecting-IP') || '') + '|' + new Date().toISOString().slice(0, 10));
  await env.DB.prepare(FORGET_IP).run();
  const recent = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM submissions WHERE ip_hash = ? AND created_at > datetime('now', ?)"
  ).bind(ip, `-${WINDOW_MIN} minutes`).first('n');
  if (recent >= PER_IP) return reply(request, form, 429, 'Too many submissions. Please try again in a few minutes.');

  const row = await env.DB.prepare(
    'INSERT INTO submissions (form, form_type, subject, email, fields, status, ip_hash) VALUES (?,?,?,?,?,?,?) RETURNING *'
  ).bind(name, oneLine(fields.form_type || 'tool_submission').slice(0, 40), subject, (fields.email || '').trim() || null,
    JSON.stringify(fields), trap ? 'spam' : 'new', ip).first();
  if (!trap && row.form_type === 'newsletter' && row.email) await subscribe(env, row.email, fields.stack);
  if (!trap) await notify(env, form, row);
  return reply(request, form, 200, 'Thanks! We got it.'); // bots that fill the hidden field see success too
}

async function parse(request, body) {
  const type = request.headers.get('Content-Type') || '';
  const out = {};
  const add = (k, v) => {
    if (typeof v !== 'string' || !v || Object.keys(out).length >= MAX_FIELDS) return; // files are ignored
    k = oneLine(k).slice(0, 60);
    if (k && k !== '__proto__') out[k] = (out[k] ? out[k] + ', ' : '') + v.slice(0, MAX_VALUE);
  };
  try {
    if (type.includes('application/json')) {
      const j = JSON.parse(new TextDecoder().decode(body));
      if (!j || typeof j !== 'object' || Array.isArray(j)) return null;
      for (const [k, v] of Object.entries(j)) add(k, typeof v === 'number' || typeof v === 'boolean' ? String(v) : v);
    } else {
      const fd = await new Response(body, { headers: { 'Content-Type': type } }).formData();
      for (const [k, v] of fd) add(k, v);
    }
  } catch (e) { return null; }
  return out;
}

async function notify(env, form, row) {
  const fields = JSON.parse(row.fields);
  const text = Object.entries(fields).map(([k, v]) => {
    const label = k.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());
    return v.includes('\n') || v.length > 80 ? `${label}:\n${v}` : `${label}: ${v}`;
  }).join('\n\n') + `\n\n--\n${form.label} form, submission #${row.id}, ${row.created_at} UTC`;
  const mail = { from: { email: form.from, name: form.label + ' forms' }, to: env.NOTIFY_TO, subject: row.subject, text };
  if (row.email && EMAIL_RE.test(row.email)) mail.replyTo = row.email;
  try {
    await env.EMAIL.send(mail);
    await env.DB.prepare("UPDATE submissions SET emailed_at = datetime('now'), tries = tries + 1, last_error = NULL WHERE id = ?").bind(row.id).run();
  } catch (e) {
    const why = `${(e && e.code) || ''} ${(e && e.message) || e}`.trim().slice(0, 300);
    console.error('email failed for submission', row.id, why);
    await env.DB.prepare('UPDATE submissions SET tries = tries + 1, last_error = ? WHERE id = ?').bind(why, row.id).run();
  }
}

async function hash(s) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(d)].slice(0, 12).map((b) => b.toString(16).padStart(2, '0')).join('');
}
function cors(request, form) {
  const o = request.headers.get('Origin');
  return form && form.origins.includes(o)
    ? { 'Access-Control-Allow-Origin': o, 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type, Accept', Vary: 'Origin' } : {};
}
// JSON for fetch(), a small page for a plain form post without JavaScript
function reply(request, form, status, message) {
  const ok = status < 400, h = { ...cors(request, form), 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };
  if ((request.headers.get('Accept') || '').includes('application/json')) {
    return new Response(JSON.stringify(ok ? { ok, message } : { ok, error: message }), { status, headers: { ...h, 'Content-Type': 'application/json' } });
  }
  const back = form ? `<p><a href="${form.back}">Back to ${form.label}</a></p>` : '';
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${ok ? 'Sent' : 'Not sent'}</title><body style="font:18px/1.5 system-ui;max-width:32em;margin:15vh auto;padding:0 20px"><h1>${message}</h1>${back}`,
    { status, headers: { ...h, 'Content-Type': 'text/html; charset=utf-8' } });
}
