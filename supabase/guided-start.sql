-- Guided start: a new agent meets Diana first, and each part of Marvberry ("room")
-- lights up once they've opened it. Empty list = brand new; null = existing agents (everything lit).
alter table public.agents add column if not exists rooms_opened text[];
-- The agent's own business name (separate from their brokerage and their broker).
alter table public.agents add column if not exists company_name text;
