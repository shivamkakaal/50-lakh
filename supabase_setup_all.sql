-- Mission 50 Lakh — Complete One-Shot Supabase Setup
-- Paste and Run this entire file in your new Supabase Project -> SQL Editor

-- 1. Core Tables
CREATE TABLE IF NOT EXISTS public.levels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    level_number INTEGER NOT NULL UNIQUE,
    name TEXT NOT NULL,
    hindi_name TEXT NOT NULL,
    target_amount NUMERIC NOT NULL,
    collected_amount NUMERIC DEFAULT 0,
    deadline TIMESTAMPTZ NOT NULL,
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'complete', 'failed', 'locked')),
    phase TEXT NOT NULL CHECK (phase IN ('trust', 'momentum', 'growth', 'advanced', 'final')),
    emotional_context TEXT NOT NULL,
    sponsor_donor_id UUID,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.donations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    amount NUMERIC NOT NULL CHECK (amount > 0),
    name TEXT,
    state TEXT,
    is_public BOOLEAN DEFAULT true,
    upi_transaction_id TEXT UNIQUE NOT NULL,
    level_id UUID REFERENCES public.levels(id),
    selfie_url TEXT,
    profession TEXT,
    message TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.activity_feed (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    message TEXT NOT NULL,
    amount NUMERIC,
    event_type TEXT NOT NULL CHECK (event_type IN ('donation', 'level_complete', 'level_failed', 'rescue_mode', 'milestone', 'streak')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.withdrawals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    amount NUMERIC NOT NULL CHECK (amount > 0),
    purpose TEXT NOT NULL,
    proof_image_url TEXT,
    withdrawal_date DATE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.creator_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    log_date DATE NOT NULL,
    personal_earnings NUMERIC DEFAULT 0,
    daily_donations NUMERIC DEFAULT 0,
    update_text TEXT NOT NULL,
    video_url TEXT,
    streak_day INTEGER DEFAULT 1,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Enable Row Level Security (RLS)
ALTER TABLE public.levels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.donations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_feed ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.withdrawals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.creator_logs ENABLE ROW LEVEL SECURITY;

-- 3. Public & Admin Policies (Idempotent)
DROP POLICY IF EXISTS "Allow public read access on levels" ON public.levels;
CREATE POLICY "Allow public read access on levels" ON public.levels FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow public update on levels" ON public.levels;
CREATE POLICY "Allow public update on levels" ON public.levels FOR UPDATE TO public USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public read access on donations" ON public.donations;
CREATE POLICY "Allow public read access on donations" ON public.donations FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow public insert on donations" ON public.donations;
CREATE POLICY "Allow public insert on donations" ON public.donations FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public update on donations" ON public.donations;
CREATE POLICY "Allow public update on donations" ON public.donations FOR UPDATE TO public USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public read access on activity_feed" ON public.activity_feed;
CREATE POLICY "Allow public read access on activity_feed" ON public.activity_feed FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow public insert on activity_feed" ON public.activity_feed;
CREATE POLICY "Allow public insert on activity_feed" ON public.activity_feed FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public read access on withdrawals" ON public.withdrawals;
CREATE POLICY "Allow public read access on withdrawals" ON public.withdrawals FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow public read access on creator_logs" ON public.creator_logs;
CREATE POLICY "Allow public read access on creator_logs" ON public.creator_logs FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow admin full access on levels" ON public.levels;
CREATE POLICY "Allow admin full access on levels" ON public.levels FOR ALL USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Allow admin full access on donations" ON public.donations;
CREATE POLICY "Allow admin full access on donations" ON public.donations FOR ALL USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Allow admin full access on activity_feed" ON public.activity_feed;
CREATE POLICY "Allow admin full access on activity_feed" ON public.activity_feed FOR ALL USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Allow admin full access on withdrawals" ON public.withdrawals;
CREATE POLICY "Allow admin full access on withdrawals" ON public.withdrawals FOR ALL USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Allow admin full access on creator_logs" ON public.creator_logs;
CREATE POLICY "Allow admin full access on creator_logs" ON public.creator_logs FOR ALL USING (auth.role() = 'authenticated');

-- 4. Storage Bucket for Selfies & Withdrawal Proofs
INSERT INTO storage.buckets (id, name, public)
VALUES ('donations', 'donations', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Allow public uploads to donations bucket" ON storage.objects;
CREATE POLICY "Allow public uploads to donations bucket"
ON storage.objects FOR INSERT TO public WITH CHECK (bucket_id = 'donations');

DROP POLICY IF EXISTS "Allow public read from donations bucket" ON storage.objects;
CREATE POLICY "Allow public read from donations bucket"
ON storage.objects FOR SELECT TO public USING (bucket_id = 'donations');

-- 5. Seed 17 Levels (Level 1 fixed deadline: Dec 13, 2026 23:59:59 IST)
INSERT INTO public.levels (level_number, name, hindi_name, target_amount, deadline, status, phase, emotional_context) VALUES
(1, 'Shuruaat', 'शुरुआत', 100, '2026-12-13T23:59:59+05:30', 'active', 'trust', 'Pehla kadam. Shuruaat yahin se hoti hai.'),
(2, 'Pehli Umeed', 'पहली उम्मीद', 1000, NOW() + INTERVAL '2 days', 'locked', 'trust', 'Umeed jaagi hai. Log saath aa rahe hain.'),
(3, 'Vishwas', 'विश्वास', 5000, NOW() + INTERVAL '5 days', 'locked', 'trust', 'Vishwas badh raha hai. Community ban rahi hai.'),
(4, 'Community', 'समुदाय', 10000, NOW() + INTERVAL '7 days', 'locked', 'trust', 'Ek community bani hai. Akele nahi hain hum.'),
(5, 'Momentum', 'रफ्तार', 25000, NOW() + INTERVAL '10 days', 'locked', 'momentum', 'Raftaar pakad li hai. Ab rukna nahi hai.'),
(6, 'Dhaara', 'धारा', 50000, NOW() + INTERVAL '15 days', 'locked', 'momentum', 'Dhaara beh rahi hai. Sab saath hain.'),
(7, 'Lakh Paar', 'लाख पार', 100000, NOW() + INTERVAL '20 days', 'locked', 'momentum', '₹1 lakh. Ye sochna bhi mushkil tha.'),
(8, 'Udaan', 'उड़ान', 200000, NOW() + INTERVAL '25 days', 'locked', 'growth', 'Udaan shuru hui. Sapne sach ho rahe hain.'),
(9, 'Himmat', 'हिम्मत', 300000, NOW() + INTERVAL '30 days', 'locked', 'growth', 'Himmat rang la rahi hai. Loan kam ho raha hai.'),
(10, 'Paanch Lakh', 'पाँच लाख', 500000, NOW() + INTERVAL '45 days', 'locked', 'growth', '10% goal done. Bahut bada milestone.'),
(11, 'Majboot', 'मज़बूत', 700000, NOW() + INTERVAL '60 days', 'locked', 'advanced', 'Foundation mazboot hai. Aage badhte hain.'),
(12, 'Das Lakh', 'दस लाख', 1000000, NOW() + INTERVAL '75 days', 'locked', 'advanced', '₹10 lakh. 20% done. Ye real hai.'),
(13, 'Iraada', 'इरादा', 1500000, NOW() + INTERVAL '90 days', 'locked', 'final', 'Iraada pakka hai. Rasta saaf hai.'),
(14, 'Junoon', 'जुनून', 2000000, NOW() + INTERVAL '110 days', 'locked', 'final', 'Junoon chadh gaya hai. ₹20 lakh done.'),
(15, 'Vishwaas', 'विश्वास', 3000000, NOW() + INTERVAL '130 days', 'locked', 'final', '60% done. Vishwaas aur mazboot.'),
(16, 'Azaadi', 'आज़ादी', 4000000, NOW() + INTERVAL '160 days', 'locked', 'final', 'Azaadi nazar aa rahi hai. ₹40 lakh.'),
(17, 'Mission Complete', 'मिशन पूरा', 5000000, NOW() + INTERVAL '200 days', 'locked', 'final', '₹50,00,000. Loan paid. Family free.')
ON CONFLICT (level_number) DO NOTHING;

-- 6. Enable Realtime (run safely)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'donations'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.donations;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'activity_feed'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.activity_feed;
  END IF;
END $$;
