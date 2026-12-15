import type { Config, Context } from '@netlify/functions';
import { checkSender, checkToken, fromThisSite, issueToken, spamReason } from '../lib/formGuard';

/**
 * Newsletter signup (footer form).
 *
 * The site never holds AWeber credentials. A signup is filed in the dashboard
 * inbox as kind "newsletter" (same write-only FORMS_INTAKE_SECRET as the
 * contact form). The dashboard stores it through the Pipeline, and the
 * Pipeline adds the person to the AWeber list with the `prospect-subscriber`
 * stage when the dashboard is the agency's own (AGENCY_NEWSLETTER_CLIENT_ID).
 *
 * Guarded like the contact form: signed token, honeypot, origin check, rate
 * limit, and a sender check that refuses domains that can't receive mail.
 * Likely spam is filed archived and never subscribed. Turnstile is left out
 * on purpose so turning it on for the contact form doesn't break this one.
 *
 * Env: FORMS_INTAKE_URL, FORMS_INTAKE_SECRET (shared with send-message.ts)
 */

const MIN_ELAPSED_SECONDS = 2;
const MAX_LENGTH = 200;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const inboxConfigured = () => Boolean(process.env.FORMS_INTAKE_URL && process.env.FORMS_INTAKE_SECRET);

const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

export default async (req: Request, _context: Context) => {
  if (req.method === 'GET') return json({ token: issueToken(), ready: inboxConfigured() }, 200);
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  if (!fromThisSite(req)) return json({ error: 'Forbidden' }, 403);

  if (!inboxConfigured()) {
    console.error('Newsletter signup needs FORMS_INTAKE_URL and FORMS_INTAKE_SECRET.');
    return json({ error: "Signups aren't open yet. Please email hello@phiferwebsolutions.com instead." }, 500);
  }

  let body: { name?: unknown; email?: unknown; website?: unknown; token?: unknown };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Malformed request.' }, 400);
  }

  // Honeypot filled: answer as if subscribed so the bot gets no signal
  if (body.website) return json({ success: true }, 200);

  const tokenProblem = checkToken(body.token, MIN_ELAPSED_SECONDS);
  if (tokenProblem) return json({ error: tokenProblem }, 400);

  const name = String(body.name ?? '').trim().slice(0, MAX_LENGTH);
  const email = String(body.email ?? '').trim().slice(0, MAX_LENGTH);
  if (!email || !EMAIL.test(email)) return json({ error: 'Please enter a valid email address.' }, 400);

  const sender = await checkSender(email);
  if (sender.invalid) return json({ error: sender.invalid }, 400);
  const spam = spamReason([name]) ?? sender.spam;

  let pagePath: string | null = null;
  try {
    pagePath = new URL(req.headers.get('referer') ?? '').pathname;
  } catch { /* no referer */ }

  const fields = [
    ...(name ? [{ label: 'First name', name: 'firstName', value: name }] : []),
    { label: 'Email', name: 'email', value: email },
  ];

  try {
    const res = await fetch(process.env.FORMS_INTAKE_URL!, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Forms-Secret': process.env.FORMS_INTAKE_SECRET! },
      body: JSON.stringify({
        formSlug: 'newsletter',
        formTitle: 'Newsletter signup',
        pagePath,
        fields,
        // Kept for review, never subscribed (the Pipeline only subscribes status "new")
        ...(spam ? { status: 'archived', notes: `Filed automatically as likely spam (${spam}). Not added to AWeber.` } : {}),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`Dashboard inbox returned ${res.status}`);
  } catch (err) {
    console.error('Newsletter signup failed:', err instanceof Error ? err.message : err);
    return json({ error: "Something went wrong. Please try again, or email hello@phiferwebsolutions.com." }, 502);
  }

  return json({ success: true }, 200);
};

export const config: Config = {
  path: '/api/subscribe',
  rateLimit: { windowLimit: 6, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
