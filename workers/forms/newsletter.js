// The Monday Price Watch email. Built from the site's own data, so there is nothing to write by hand:
// price changes logged in the last 7 days, how many prices were checked, and one newly listed tool.
//
// It sends only when both of these are set on the Worker (Settings → Variables and secrets):
//   POSTAL_ADDRESS     the mailing address US law (CAN-SPAM) requires in the footer
//   SENDGRID_API_KEY   (secret) or, without it, Cloudflare's own sending with NEWSLETTER_VIA = "cloudflare" (Workers Paid)
const SITE = 'https://successgravity.com';
const FROM = { email: 'help@successgravity.com', name: 'Success Gravity' };
const SEND_HOUR_UTC = 15, PER_RUN = 15;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const day = (d) => d.toISOString().slice(0, 10);
const token = () => [...crypto.getRandomValues(new Uint8Array(18))].map((b) => b.toString(16).padStart(2, '0')).join('');

const page = (h, b) => new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>${h}</title><body style="font:18px/1.5 system-ui;max-width:32em;margin:15vh auto;padding:0 20px"><h1>${h}</h1>${b}`,
  { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } });
const button = (t) => `<form method="post"><button style="font:inherit;padding:10px 18px">${t}</button></form>`;
const canSend = (env) => !!(env.SENDGRID_API_KEY || env.NEWSLETTER_VIA === 'cloudflare');

// A signup stays 'pending' until its owner confirms, so nobody can subscribe someone else.
// Someone who already confirmed stays active; signing up again after unsubscribing asks again.
export async function subscribe(env, email, stack) {
  await env.DB.prepare(
    `INSERT INTO subscribers (email, token, stack, status) VALUES (?,?,?,'pending')
     ON CONFLICT(email) DO UPDATE SET stack = COALESCE(excluded.stack, stack),
       confirm_wanted = 1, status = CASE WHEN status = 'active' THEN 'active' ELSE 'pending' END`
  ).bind(email.trim().toLowerCase(), token(), (stack || '').slice(0, 2000) || null).run();
  await sendConfirmations(env);
}

// At most one confirmation per address a day, and three in all
export async function sendConfirmations(env) {
  if (!canSend(env)) return 0;
  const due = "status = 'pending' AND confirms < 3 AND (confirm_sent_at IS NULL OR (confirm_wanted = 1 AND confirm_sent_at < datetime('now','-1 day')))";
  const { results } = await env.DB.prepare(`SELECT * FROM subscribers WHERE ${due} ORDER BY id LIMIT 10`).all();
  let sent = 0;
  for (const s of results) {
    const claim = await env.DB.prepare(`UPDATE subscribers SET confirm_sent_at = datetime('now'), confirm_wanted = 0, confirms = confirms + 1 WHERE id = ? AND ${due} RETURNING id`).bind(s.id).first();
    if (!claim) continue;
    const url = `${SITE}/api/forms/confirm?t=${s.token}`;
    const text = `Someone, hopefully you, signed up this address for the Monday Price Watch from Success Gravity: one short email each Monday with software price changes.\n\nConfirm here: ${url}\n\nNot you? Ignore this email and you won't hear from us.`;
    const html = `<div style="font:16px/1.5 Arial,sans-serif;color:#1b1540;max-width:560px"><p>Someone, hopefully you, signed up this address for the Monday Price Watch from Success Gravity: one short email each Monday with software price changes.</p><p><a href="${url}" style="background:#4f35e0;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;display:inline-block">Confirm my signup</a></p><p style="font-size:13px;color:#666">Not you? Ignore this email and you won't hear from us.</p></div>`;
    try { await deliver(env, s, { subject: 'Confirm your Monday Price Watch signup', text, html }); sent++; } catch (e) { await fail(env, s, e); }
  }
  return sent;
}
async function fail(env, s, e) {
  const why = String((e && e.message) || e).slice(0, 300);
  console.error('newsletter email failed for subscriber', s.id, why);
  await env.DB.prepare('UPDATE subscribers SET last_error = ? WHERE id = ?').bind(why, s.id).run();
}

// GET shows a button (mail scanners open links on their own); POST does it, also for one-click unsubscribe in Gmail
export async function manage(request, env, action) {
  const t = new URL(request.url).searchParams.get('t') || '';
  const row = /^[0-9a-f]{36}$/.test(t) && await env.DB.prepare('SELECT id, status FROM subscribers WHERE token = ?').bind(t).first();
  if (!row) return page('This link has expired', `<p>Email <a href="mailto:${FROM.email}">${FROM.email}</a> and we will sort it out.</p>`);
  const set = (st, from) => env.DB.prepare(`UPDATE subscribers SET status = ? WHERE id = ? AND status IN (${from})`).bind(st, row.id).run();
  if (action === 'confirm') {
    if (row.status === 'unsubscribed') return page('You are unsubscribed', '<p>Sign up again on the site if you want the Monday email back.</p>');
    if (request.method !== 'POST' && row.status !== 'active') return page('Get the Monday Price Watch?', button('Yes, sign me up'));
    await set('active', "'pending'");
    return page('You are on the list', '<p>The next Monday email will come to you.</p>');
  }
  if (request.method === 'POST') { await set('unsubscribed', "'active','pending'"); return page('You are unsubscribed', '<p>You will not get the Monday email again.</p>'); }
  return page('Unsubscribe from the Monday Price Watch?', button('Unsubscribe'));
}

// Called through /api/forms/run; does work only on Mondays from 15:00 UTC, once per subscriber per week
export async function sendMonday(env, now = new Date()) {
  if (now.getUTCDay() !== 1 || now.getUTCHours() < SEND_HOUR_UTC) return 0;
  if (!env.POSTAL_ADDRESS || !canSend(env)) { console.warn('newsletter not configured'); return 0; }
  const issue = day(now);
  const { results } = await env.DB.prepare(
    "SELECT * FROM subscribers WHERE status = 'active' AND (last_issue IS NULL OR last_issue < ?) ORDER BY id LIMIT ?"
  ).bind(issue, PER_RUN).all();
  if (!results.length) return 0;
  const get = async (p) => { const r = await fetch(SITE + p); if (!r.ok) throw new Error(p + ' ' + r.status); return r.json(); };
  const [prices, tools] = [await get('/data/price-changes.json'), (await get('/data/tools.json')).tools];
  let sent = 0;
  for (const s of results) {
    // Claim first: two runs at once, or a crash, can never send the same issue twice
    const claim = await env.DB.prepare("UPDATE subscribers SET last_issue = ? WHERE id = ? AND status = 'active' AND (last_issue IS NULL OR last_issue < ?) RETURNING id").bind(issue, s.id, issue).first();
    if (!claim) continue;
    try { await deliver(env, s, compose(prices, tools, now, s, env.POSTAL_ADDRESS)); sent++; }
    catch (e) { await fail(env, s, e); }
  }
  return sent;
}

export function compose(prices, tools, now, sub, address) {
  const since = day(new Date(now - 7 * 864e5)), byId = Object.fromEntries(tools.map((t) => [t.id, t]));
  const mine = new Set((sub.stack || '').split(',').map((x) => x.trim()).filter(Boolean));
  const changes = prices.entries.filter((e) => e.date >= since && e.date <= day(now))
    .sort((a, b) => mine.has(b.tool) - mine.has(a.tool) || (a.date < b.date ? 1 : -1)).slice(0, 12);
  const checked = tools.filter((t) => t.vd >= since && t.vd <= day(now)).length;
  const pick = tools.filter((t) => t.ad >= since && t.vd && t.b).sort((a, b) => b.free - a.free || (a.ad < b.ad ? 1 : -1))[0];
  const un = `${SITE}/api/forms/unsubscribe?t=${sub.token}`;
  const subject = changes.length ? `Price Watch: ${changes[0].name}${changes.length > 1 ? ` and ${changes.length - 1} more` : ''} changed` : 'Price Watch: no price changes this week';
  const T = ['The Monday Price Watch', ''], H = ['<h1 style="font-size:22px;margin:0 0 16px">The Monday Price Watch</h1>'];
  if (changes.length) {
    for (const c of changes) {
      const tag = mine.has(c.tool) ? ' (in your stack)' : '';
      T.push(`${c.name}${tag}`, `Was: ${c.from}`, `Now: ${c.to}`, c.note || '', `Source: ${c.source}`, '');
      H.push(`<p style="margin:0 0 18px"><b>${esc(c.name)}${tag}</b><br>Was: ${esc(c.from)}<br>Now: <b>${esc(c.to)}</b><br>${esc(c.note)} <a href="${esc(c.source)}">Source</a></p>`);
    }
  } else { T.push('We logged no price changes this week.', ''); H.push('<p>We logged no price changes this week.</p>'); }
  if (checked) { const l = `Prices checked on vendors' own pages this week: ${checked}.`; T.push(l, ''); H.push(`<p>${esc(l)}</p>`); }
  if (pick) {
    const l = `${SITE}/pricing/${pick.id}/`;
    T.push(`New in the directory: ${pick.n}`, pick.b, `Price: ${pick.p}`, l, '');
    H.push(`<p style="margin:18px 0"><b>New in the directory: <a href="${l}">${esc(pick.n)}</a></b><br>${esc(pick.b)}<br>Price: ${esc(pick.p)}</p>`);
  }
  T.push(`All changes: ${SITE}/price-watch/`, '', '--', 'You signed up for this at successgravity.com.', `Unsubscribe: ${un}`, `Success Gravity, ${address}`);
  H.push(`<p><a href="${SITE}/price-watch/">See all price changes</a></p><hr style="border:0;border-top:1px solid #ddd;margin:24px 0"><p style="font-size:13px;color:#666">You signed up for this at successgravity.com. <a href="${un}">Unsubscribe</a><br>Success Gravity, ${esc(address)}</p>`);
  return { subject, text: T.join('\n'), html: `<div style="font:16px/1.5 Arial,sans-serif;color:#1b1540;max-width:560px">${H.join('')}</div>`, un };
}

async function deliver(env, s, m) {
  const headers = m.un ? { 'List-Unsubscribe': `<${m.un}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } : {};
  if (!env.SENDGRID_API_KEY) return env.EMAIL_OUT.send({ from: FROM, to: s.email, subject: m.subject, text: m.text, html: m.html, headers });
  const r = await fetch('https://api.sendgrid.com/v3/mail/send', {
    method: 'POST', headers: { Authorization: `Bearer ${env.SENDGRID_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ personalizations: [{ to: [{ email: s.email }] }], from: FROM, subject: m.subject, headers,
      content: [{ type: 'text/plain', value: m.text }, { type: 'text/html', value: m.html }],
      tracking_settings: { click_tracking: { enable: false }, open_tracking: { enable: false } } }),
  });
  if (!r.ok) throw new Error('SendGrid ' + r.status);
}
