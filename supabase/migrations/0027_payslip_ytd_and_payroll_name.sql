-- Year-to-date figures per payslip (previous employment + cumulative periods),
-- and the employee's full payroll name as held in FreeAgent.
alter table payslips add column if not exists ytd_gross numeric(12,2);
alter table payslips add column if not exists ytd_tax numeric(12,2);
alter table payslips add column if not exists ytd_ni numeric(12,2);
alter table workers add column if not exists payroll_name text;
