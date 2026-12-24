// FreeAgent payslip sync: refreshes the access token, pulls payroll periods and
// payslips for the current and previous tax year, maps each FreeAgent user to a
// worker, and upserts payslips. Runs on the nightly cron and on the Settings
// "Sync now" button. FreeAgent sends payslips as components, so gross and net
// are derived here.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const CLIENT_ID = "Qv4sK9-j5bAuFUzmBg3PAw";
const TOKEN_URL = "https://api.freeagent.com/v2/token_endpoint";
const API = "https://api.freeagent.com/v2";
const UA = "DL-People-Compliance (dlbusinesssystems.com)";

const PAY = ["basic_pay","bonus","overtime","commission","allowance","other_payments","absence_payments","statutory_sick_pay","statutory_maternity_pay","statutory_paternity_pay","statutory_adoption_pay","additional_statutory_paternity_pay","statutory_parental_bereavement_pay","statutory_parental_bereavement_pay_n_ireland","statutory_neonatal_care_pay"];
const DED = ["tax_deducted","employee_ni","employee_pension","employee_pension_salary_sacrifice","employee_pension_not_under_net_pay","student_loan_deduction","postgrad_loan_deduction","other_deductions","other_deductions_from_net_pay","payroll_giving","attachments","other_salary_sacrifice_deductions"];

function json(o: unknown, s = 200) { return new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } }); }
const n1 = (v: unknown) => { if (v === undefined || v === null || v === "") return 0; const x = Number(v); return isNaN(x) ? 0 : x; };
const sum = (o: Record<string, unknown>, keys: string[]) => keys.reduce((a, k) => a + n1(o[k]), 0);
const r2 = (x: number) => Math.round(x * 100) / 100;

Deno.serve(async () => {
  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "", { auth: { persistSession: false } });
  const secret = Deno.env.get("FREEAGENT_CLIENT_SECRET");
  if (!secret) return json({ error: "FREEAGENT_CLIENT_SECRET not set" }, 500);

  const { data: tok, error: tErr } = await supabase.from("freeagent_tokens").select("*").eq("id", 1).maybeSingle();
  if (tErr || !tok || !tok.refresh_token) return json({ error: "Not connected to FreeAgent. Authorise first." }, 400);

  let access = tok.access_token as string;
  const expSoon = !tok.expires_at || new Date(tok.expires_at as string).getTime() < Date.now() + 120000;
  if (expSoon) {
    const body = new URLSearchParams({ grant_type: "refresh_token", refresh_token: tok.refresh_token as string, client_id: CLIENT_ID, client_secret: secret });
    const r = await fetch(TOKEN_URL, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", "Accept": "application/json", "User-Agent": UA }, body });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.access_token) return json({ error: "Token refresh failed", status: r.status, detail: j }, 502);
    access = j.access_token;
    await supabase.from("freeagent_tokens").update({ access_token: j.access_token, refresh_token: j.refresh_token ?? tok.refresh_token, expires_at: new Date(Date.now() + ((j.expires_in ?? 0) * 1000)).toISOString(), raw: j, updated_at: new Date().toISOString() }).eq("id", 1);
  }

  const fa = (path: string) => fetch(`${API}${path}`, { headers: { Authorization: `Bearer ${access}`, Accept: "application/json", "User-Agent": UA } });

  const cache: Record<string, string | null> = {};
  async function resolveWorker(userUrl: string): Promise<string | null> {
    if (userUrl in cache) return cache[userUrl];
    let workerId: string | null = null;
    const { data: byUrl } = await supabase.from("workers").select("id").eq("freeagent_user_url", userUrl).maybeSingle();
    if (byUrl) workerId = byUrl.id;
    if (!workerId) {
      const ur = await fa(`/users/${userUrl.split("/").pop()}`);
      if (ur.ok) { const uj = await ur.json().catch(() => ({})); const email = uj?.user?.email; if (email) { const { data: byEmail } = await supabase.from("workers").select("id").ilike("personal_email", email).maybeSingle(); if (byEmail) { workerId = byEmail.id; await supabase.from("workers").update({ freeagent_user_url: userUrl }).eq("id", workerId); } } }
    }
    if (!workerId) {
      const { data: actives } = await supabase.from("workers").select("id").neq("employment_status", "left");
      if (actives && actives.length === 1) { workerId = actives[0].id; await supabase.from("workers").update({ freeagent_user_url: userUrl }).eq("id", workerId); }
    }
    cache[userUrl] = workerId;
    return workerId;
  }

  const now = new Date();
  const taxYearEnd = (now.getUTCMonth() + 1) >= 4 ? now.getUTCFullYear() + 1 : now.getUTCFullYear();
  const years = [taxYearEnd, taxYearEnd - 1];

  let upserted = 0, periodsSeen = 0, mapped = 0, unmapped = 0;
  const notes: string[] = [];

  for (const year of years) {
    const pr = await fa(`/payroll/${year}`);
    if (pr.status === 401) return json({ error: "FreeAgent rejected the token (401)." }, 502);
    if (pr.status === 403) { notes.push(`${year}: access level does not permit payroll (403)`); continue; }
    if (!pr.ok) { notes.push(`${year}: periods request failed (${pr.status})`); continue; }
    const pj = await pr.json().catch(() => ({}));
    const periods = (pj.periods ?? []) as Record<string, unknown>[];
    for (const p of periods) {
      const periodNo = p.period as number;
      const dr = await fa(`/payroll/${year}/${periodNo}`);
      if (!dr.ok) continue;
      periodsSeen++;
      const dj = await dr.json().catch(() => ({}));
      const per = (dj.period ?? dj) as Record<string, unknown>;
      const slips = ((per.payslips ?? dj.payslips ?? []) as Record<string, unknown>[]);
      for (const s of slips) {
        const userUrl = (s.user as string) ?? "";
        if (!userUrl) continue;
        const workerId = await resolveWorker(userUrl);
        workerId ? mapped++ : unmapped++;
        const gross = r2(sum(s, PAY));
        const deductions = r2(sum(s, DED));
        const payload = {
          worker_id: workerId, freeagent_user_url: userUrl, period_year: year, period: periodNo,
          dated_on: (s.dated_on as string) ?? (per.dated_on as string) ?? null, frequency: (s.frequency as string) ?? (per.frequency as string) ?? null,
          gross_pay: gross, net_pay: r2(gross - deductions),
          income_tax: r2(n1(s.tax_deducted)), employee_ni: r2(n1(s.employee_ni)), pension: r2(n1(s.employee_pension)),
          raw: s, updated_at: new Date().toISOString(),
        };
        const { data: ex } = await supabase.from("payslips").select("id").eq("freeagent_user_url", userUrl).eq("period_year", year).eq("period", periodNo).maybeSingle();
        if (ex) await supabase.from("payslips").update(payload).eq("id", ex.id);
        else await supabase.from("payslips").insert(payload);
        upserted++;
      }
    }
  }

  return json({ ok: true, years, periodsSeen, payslips: upserted, mapped, unmapped, notes });
});
