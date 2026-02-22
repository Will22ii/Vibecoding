-- RLS and profiles for shuttle bus app.
-- Run in Supabase SQL Editor or via supabase db push.
-- Requires: tables products, routes, bookings and RPC create_booking_and_reserve_seats, cancel_booking_and_release_seats.

-- ─── 1. Profiles (role per user; used by RLS) ───
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('admin', 'customer')) DEFAULT 'customer',
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Users can read their own profile.
CREATE POLICY "Users can read own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

-- Only service role or trigger can insert/update (e.g. on signup). Optionally allow user to read only.
-- We'll insert profile on first sign-in from app or use a trigger.
CREATE POLICY "Users can update own profile (role set by app or backend)"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

-- Allow insert for authenticated (so first login can create profile).
CREATE POLICY "Authenticated can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- Helper: is the current user an admin?
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- ─── 2. Bookings: add user_id if missing ───
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'bookings' AND column_name = 'user_id'
  ) THEN
    ALTER TABLE public.bookings
    ADD COLUMN user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;
  END IF;
END $$;

-- Set user_id on insert when null (so RPC insert gets current user).
CREATE OR REPLACE FUNCTION public.set_booking_user_id()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.user_id IS NULL THEN
    NEW.user_id := auth.uid();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS set_booking_user_id_trigger ON public.bookings;
CREATE TRIGGER set_booking_user_id_trigger
  BEFORE INSERT ON public.bookings
  FOR EACH ROW
  EXECUTE PROCEDURE public.set_booking_user_id();

-- ─── 3. Enable RLS on products, routes, bookings ───
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.routes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;

-- ─── 4. Products policies ───
-- SELECT: all (including anon if you want public listing; otherwise authenticated)
CREATE POLICY "Products are readable by all"
  ON public.products FOR SELECT
  USING (true);

CREATE POLICY "Only admin can insert products"
  ON public.products FOR INSERT
  WITH CHECK (public.is_admin());

CREATE POLICY "Only admin can update products"
  ON public.products FOR UPDATE
  USING (public.is_admin());

CREATE POLICY "Only admin can delete products"
  ON public.products FOR DELETE
  USING (public.is_admin());

-- ─── 5. Routes policies ───
CREATE POLICY "Routes are readable by all"
  ON public.routes FOR SELECT
  USING (true);

CREATE POLICY "Only admin can insert routes"
  ON public.routes FOR INSERT
  WITH CHECK (public.is_admin());

CREATE POLICY "Only admin can update routes"
  ON public.routes FOR UPDATE
  USING (public.is_admin());

CREATE POLICY "Only admin can delete routes"
  ON public.routes FOR DELETE
  USING (public.is_admin());

-- ─── 6. Bookings policies ───
-- INSERT: authenticated only (user_id set by trigger or RPC)
CREATE POLICY "Authenticated can insert bookings"
  ON public.bookings FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

-- SELECT: own rows or admin
CREATE POLICY "Users can read own bookings or admin all"
  ON public.bookings FOR SELECT
  USING (
    user_id = auth.uid()
    OR public.is_admin()
  );

CREATE POLICY "Users can update own bookings or admin all"
  ON public.bookings FOR UPDATE
  USING (
    user_id = auth.uid()
    OR public.is_admin()
  );

CREATE POLICY "Users can delete own bookings or admin all"
  ON public.bookings FOR DELETE
  USING (
    user_id = auth.uid()
    OR public.is_admin()
  );

-- ─── 7. RPC must run with SECURITY DEFINER and set user_id ───
-- If your create_booking_and_reserve_seats inserts into bookings, ensure it sets user_id = auth.uid().
-- Example (adjust to your existing RPC body):
--   NEW.user_id := auth.uid(); in a trigger (already done above), so RPC just inserts and trigger sets user_id.
-- If the RPC inserts directly, add user_id to the insert: user_id := auth.uid().

COMMENT ON TABLE public.profiles IS 'User roles for RLS; admin can manage products/routes and see all bookings.';

-- To grant a user admin role (run in SQL Editor with the user's UUID):
--   INSERT INTO public.profiles (id, role) VALUES ('user-uuid-here', 'admin')
--   ON CONFLICT (id) DO UPDATE SET role = 'admin', updated_at = now();
