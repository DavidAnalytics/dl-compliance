-- National Insurance number on workers (sourced from FreeAgent during payroll sync).
alter table workers add column if not exists national_insurance text;
