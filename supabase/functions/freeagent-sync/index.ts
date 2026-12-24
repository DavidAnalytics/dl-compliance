import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const CLIENT_ID = "Qv4sK9-j5bAuFUzmBg3PAw";
const TOKEN_URL = "https://api.freeagent.com/v2/token_endpoint";
const API = "https://api.freeagent.com/v2";
const UA = "DL-People-Compliance (dlbusinesssystems.com)";

// FreeAgent payslips are a set of components. Gross and net are derived from the
// same components FreeAgent uses, so stored figures match the FreeAgent view.
// A tax refund arrives as a negative tax_deducted, so net can exceed gross.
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

  // Strict mapping: a payslip is stored only for the worker whose freeagent_user_url
  // matches the payslip's user. Users with no worker record are skipped entirely.
  const cache: Record<string, string | null> = {};
  async function resolveWorker(userUrl: string): Promise<string | null> {
    if (userUrl in cache) return cache[userUrl];
    const { data: byUrl } = await supabase.from("workers").select("id").eq("freeagent_user_url", userUrl).maybeSingle();
    const workerId = byUrl ? byUrl.id : null;
    cache[userUrl] = workerId;
    return workerId;
  }

  // Per-user detail (NI number, name) from /users/:id, fetched once per user.
  const userMeta: Record<string, { ni: string | null; name: string | null }> = {};
  async function getUserMeta(userUrl: string) {
    if (userUrl in userMeta) return userMeta[userUrl];
    let ni: string | null = null, name: string | null = null;
    const ur = await fa(`/users/${userUrl.split("/").pop()}`);
    if (ur.ok) { const uj = await ur.json().catch(() => ({})); const u = uj.user ?? {}; ni = u.ni_number ?? null; name = [u.first_name, u.last_name].filter(Boolean).join(" ") || null; }
    userMeta[userUrl] = { ni, name };
    return userMeta[userUrl];
  }

  const now = new Date();
  const taxYearEnd = (now.getUTCMonth() + 1) >= 4 ? now.getUTCFullYear() + 1 : now.getUTCFullYear();
  const years = [taxYearEnd, taxYearEnd - 1];

  let upserted = 0, periodsSeen = 0, mapped = 0, skipped = 0;
  const notes: string[] = [];

  type Row = { periodNo: number; dated_on: string | null; frequency: string | null; s: Record<string, unknown>; gross: number; deductions: number; tax: number; ni: number; pension: number };

  for (const year of years) {
    const pr = await fa(`/payroll/${year}`);
    if (pr.status === 401) return json({ error: "FreeAgent rejected the token (401)." }, 502);
    if (pr.status === 403) { notes.push(`${year}: access level does not permit payroll (403)`); continue; }
    if (!pr.ok) { notes.push(`${year}: periods request failed (${pr.status})`); continue; }
    const pj = await pr.json().catch(() => ({}));
    const periods = (pj.periods ?? []) as Record<string, unknown>[];

    // Payroll profiles carry the home address and opening (previous-employment) balances.
    const profMap: Record<string, { addr: string | null; prevPay: number; prevTax: number }> = {};
    const ppr = await fa(`/payroll_profiles/${year}`);
    if (ppr.ok) {
      const ppj = await ppr.json().catch(() => ({}));
      for (const p of (ppj.profiles ?? []) as Record<string, unknown>[]) {
        const lines = [p.address_line_1, p.address_line_2, p.address_line_3, p.address_line_4].filter(Boolean);
        const addr = [...lines, p.postcode].filter(Boolean).join("\n") || null;
        profMap[p.user as string] = { addr, prevPay: n1(p.total_pay_in_previous_employment), prevTax: n1(p.total_tax_in_previous_employment) };
      }
    }

    // Gather all payslips for the year, grouped by worker, so YTD can accumulate in order.
    const byWorker: Record<string, { userUrl: string; rows: Row[] }> = {};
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
        if (!workerId) { skipped++; continue; }
        mapped++;
        if (!byWorker[workerId]) byWorker[workerId] = { userUrl, rows: [] };
        byWorker[workerId].rows.push({
          periodNo, dated_on: (s.dated_on as string) ?? (per.dated_on as string) ?? null,
          frequency: (s.frequency as string) ?? (per.frequency as string) ?? null,
          s, gross: r2(sum(s, PAY)), deductions: r2(sum(s, DED)),
          tax: r2(n1(s.tax_deducted)), ni: r2(n1(s.employee_ni)), pension: r2(n1(s.employee_pension)),
        });
      }
    }

    for (const workerId of Object.keys(byWorker)) {
      const { userUrl, rows } = byWorker[workerId];
      const meta = await getUserMeta(userUrl);
      const prof = profMap[userUrl] ?? { addr: null, prevPay: 0, prevTax: 0 };

      const wUpd: Record<string, unknown> = {};
      if (meta.ni) wUpd.national_insurance = meta.ni;
      if (meta.name) wUpd.payroll_name = meta.name;
      if (prof.addr) wUpd.home_address = prof.addr;
      if (Object.keys(wUpd).length) await supabase.from("workers").update(wUpd).eq("id", workerId);

      rows.sort((a, b) => a.periodNo - b.periodNo);
      let cumG = prof.prevPay, cumT = prof.prevTax, cumN = 0;
      for (const row of rows) {
        cumG = r2(cumG + row.gross); cumT = r2(cumT + row.tax); cumN = r2(cumN + row.ni);
        const payload = {
          worker_id: workerId, freeagent_user_url: userUrl, period_year: year, period: row.periodNo,
          dated_on: row.dated_on, frequency: row.frequency,
          gross_pay: row.gross, net_pay: r2(row.gross - row.deductions),
          income_tax: row.tax, employee_ni: row.ni, pension: row.pension,
          ytd_gross: cumG, ytd_tax: cumT, ytd_ni: cumN,
          raw: row.s, updated_at: new Date().toISOString(),
        };
        const { data: ex } = await supabase.from("payslips").select("id").eq("worker_id", workerId).eq("period_year", year).eq("period", row.periodNo).maybeSingle();
        if (ex) await supabase.from("payslips").update(payload).eq("id", ex.id);
        else await supabase.from("payslips").insert(payload);
        upserted++;
      }
    }
  }

  return json({ ok: true, years, periodsSeen, payslips: upserted, mapped, skipped, notes });
});
