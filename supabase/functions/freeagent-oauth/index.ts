// FreeAgent OAuth: starts the consent flow and receives the callback, then
// stores the tokens. Deployed with verify_jwt = false (FreeAgent's browser
// redirect carries no Supabase JWT). The client secret is an edge-function
// secret (FREEAGENT_CLIENT_SECRET), never in the frontend.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const CLIENT_ID = "Qv4sK9-j5bAuFUzmBg3PAw";
const REDIRECT_URI = "https://usedlwwfursasuybzhvz.supabase.co/functions/v1/freeagent-oauth";
const AUTH_URL = "https://api.freeagent.com/v2/approve_app";
const TOKEN_URL = "https://api.freeagent.com/v2/token_endpoint";
const STATE = "dlbcs-freeagent-2026";

function page(inner: string, status = 200) {
  return new Response(`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>FreeAgent</title><style>body{font-family:Arial,Helvetica,sans-serif;color:#1f1b3a;background:#f4f4fb;display:flex;min-height:100vh;align-items:center;justify-content:center;margin:0}.card{background:#fff;border:1px solid #e7e6f1;border-radius:16px;padding:32px 36px;max-width:420px;text-align:center;box-shadow:0 20px 40px -24px rgba(31,27,58,.4)}h2{color:#514ad6;margin:0 0 8px}p{color:#5c5676;line-height:1.5}</style></head><body><div class="card">${inner}</div></body></html>`, { status, headers: { "Content-Type": "text/html; charset=utf-8" } });
}

Deno.serve(async (req: Request) => {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  if (!code) {
    const auth = new URL(AUTH_URL);
    auth.searchParams.set("client_id", CLIENT_ID);
    auth.searchParams.set("response_type", "code");
    auth.searchParams.set("redirect_uri", REDIRECT_URI);
    auth.searchParams.set("state", STATE);
    return Response.redirect(auth.toString(), 302);
  }

  if (state !== STATE) return page("<h2>Could not continue</h2><p>Security check failed. Please start the connection again from the app.</p>", 400);

  const secret = Deno.env.get("FREEAGENT_CLIENT_SECRET");
  if (!secret) return page("<h2>Not configured yet</h2><p>The FreeAgent secret has not been set on the server. Add it in Supabase, then try again.</p>", 500);

  const body = new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: REDIRECT_URI, client_id: CLIENT_ID, client_secret: secret });
  const res = await fetch(TOKEN_URL, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", "Accept": "application/json" }, body });
  const tok = await res.json().catch(() => ({}));
  if (!res.ok || !tok.access_token) return page(`<h2>Authorisation failed</h2><p>FreeAgent did not return a token. ${res.status}</p>`, 500);

  const expires_at = new Date(Date.now() + ((tok.expires_in ?? 0) * 1000)).toISOString();
  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "", { auth: { persistSession: false } });
  const up = await supabase.from("freeagent_tokens").upsert({ id: 1, access_token: tok.access_token, refresh_token: tok.refresh_token ?? null, expires_at, scope: tok.scope ?? null, raw: tok, updated_at: new Date().toISOString() });
  if (up.error) return page(`<h2>Almost there</h2><p>Connected to FreeAgent but could not save the token: ${up.error.message}</p>`, 500);

  return page("<h2>FreeAgent connected</h2><p>All set. You can close this tab and return to DL People &amp; Compliance. The first payslip sync can be run from Settings.</p>");
});
