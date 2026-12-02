-- ============================================================================
-- Clube de Vantagens: membros (grátis e pagos) e a ligação com o Clube Certo.
-- Só acrescenta; não altera dados existentes.
-- RLS sem políticas: só o servidor (service_role) acessa.
-- Os cupons e as regras Grátis/Pago ficam no painel (settings.clube).
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.club_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  name text NOT NULL,
  cpf text NOT NULL UNIQUE,
  phone text,
  birth_date date,
  status text NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente','ativo','bloqueado')),
  -- Até quando vale o plano pago (assinatura paga ou cortesia dada no painel)
  paid_until timestamptz,
  courtesy boolean NOT NULL DEFAULT false,
  billing_cycle text CHECK (billing_cycle IN ('MONTHLY','YEARLY')),
  price_cents integer,
  asaas_customer_id text,
  asaas_subscription_id text UNIQUE,
  subscription_status text,
  invoice_url text,
  login_hash text,
  login_expires_at timestamptz,
  -- Situação no Clube Certo na última sincronização
  cc_active boolean NOT NULL DEFAULT false,
  cc_level text,
  cc_products jsonb NOT NULL DEFAULT '[]'::jsonb,
  cc_version text,
  cc_synced_at timestamptz,
  cc_error text,
  history jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);
CREATE INDEX IF NOT EXISTS idx_club_members_created ON public.club_members(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_club_members_login ON public.club_members(login_hash);
CREATE INDEX IF NOT EXISTS idx_club_members_paid ON public.club_members(cc_level, paid_until);
ALTER TABLE public.club_members ENABLE ROW LEVEL SECURITY;
