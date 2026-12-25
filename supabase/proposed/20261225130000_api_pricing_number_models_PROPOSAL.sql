-- APPLIED 25.12.2026 with ZURIEL's approval, as migration api_pricing_number_models_v1.
-- Prices for the two models of the number page (ZURIEL 25.12.2026, speed update). Without these rows the site budget refuses every call with them
-- (service_budget_unpriced), so this runs BEFORE the ai-analyze code that names the models is deployed.
-- Source: Anthropic's public price list, read 25.12.2026. claude-haiku-5-5 is the price of a prompt up to 100,000 tokens; a number prompt is far below it.
insert into public.api_pricing (model, usd_per_m_input, usd_per_m_output, usd_to_ils, valid_from)
values
  ('claude-haiku-5-5', 0.10, 0.50, 3.010, date '2026-12-25'),
  ('claude-sonnet-5-6', 2.00, 10.00, 3.010, date '2026-12-25')
on conflict (model, valid_from) do nothing;

-- Rollback (only after the previous ai-analyze is live again):
-- delete from public.api_pricing where model in ('claude-haiku-5-5', 'claude-sonnet-5-6') and valid_from = date '2026-12-25';
