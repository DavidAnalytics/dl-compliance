-- Migration 0025: employer PAYE reference, shown on payslips.
alter table organisation add column if not exists paye_reference text;
