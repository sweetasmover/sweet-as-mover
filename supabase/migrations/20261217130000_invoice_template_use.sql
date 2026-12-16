-- The owner's deposit for inter-island moves is 30%, and each template says when SAM Office should suggest it.
update public.invoice_templates set name = 'Inter-island deposit (30%)', percent = 30 where name = 'Half up front (50%)';
alter table public.invoice_templates add column use_for text unique check (use_for in ('standard', 'inter_island', 'up_front', 'balance'));
update public.invoice_templates set use_for = case sort when 1 then 'standard' when 2 then 'inter_island' when 3 then 'up_front' when 4 then 'balance' end;
