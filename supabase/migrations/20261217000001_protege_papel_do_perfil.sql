-- A política "Users can update their own profile" não restringe colunas, então
-- qualquer conta logada conseguiria gravar role = 'admin' na própria linha.
-- Esta trava só deixa definir ou mudar o papel: um admin, o servidor (service_role)
-- ou quem opera o banco direto. SECURITY INVOKER de propósito: precisa enxergar
-- o current_user de quem fez o pedido.
CREATE OR REPLACE FUNCTION public.profiles_protege_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF current_user NOT IN ('anon', 'authenticated') THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.role = 'student' THEN
      RETURN NEW;
    END IF;
  ELSIF NEW.role IS NOT DISTINCT FROM OLD.role THEN
    RETURN NEW;
  END IF;

  IF EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin') THEN
    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'Apenas um administrador pode definir o papel de uma conta.'
    USING ERRCODE = 'insufficient_privilege';
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_protege_role ON public.profiles;
CREATE TRIGGER trg_profiles_protege_role
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.profiles_protege_role();
