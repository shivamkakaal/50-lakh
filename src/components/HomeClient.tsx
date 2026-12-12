'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import ScreenOneDonate from '@/components/ScreenOneDonate';
import ScreenTwoDetails from '@/components/ScreenTwoDetails';
import StickyActionBar from '@/components/StickyActionBar';
import ThankYouModal from '@/components/ThankYouModal';
import { supabase, fetchCurrentLevel } from '@/lib/supabase';
import { LEVEL_1_DEADLINE } from '@/lib/constants';
import type { Level } from '@/lib/types';

interface HomeClientProps {
  initialLevel: Level;
  initialTotalCollected: number;
  initialTotalSupporters: number;
}

function HomeContent({
  initialLevel,
  initialTotalCollected,
  initialTotalSupporters,
}: HomeClientProps) {
  const searchParams = useSearchParams();
  const [totalCollected, setTotalCollected] = useState(initialTotalCollected);
  const [totalSupporters, setTotalSupporters] = useState(initialTotalSupporters);
  const [currentLevel, setCurrentLevel] = useState<Level>(initialLevel);
  const [showThankYou, setShowThankYou] = useState(false);
  const [lastDonation, setLastDonation] = useState(0);
  const [lastTxnId, setLastTxnId] = useState<string | undefined>(undefined);

  useEffect(() => {
    const channel = supabase
      .channel('public_updates')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'donations' }, (payload) => {
        const newDonation = payload.new as { state?: string; amount: number };
        if (newDonation.state === 'success') {
          setTotalCollected((prev) => prev + Number(newDonation.amount));
          setTotalSupporters((prev) => prev + 1);
          setCurrentLevel((prev) => ({
            ...prev,
            collected_amount: Number(prev.collected_amount) + Number(newDonation.amount),
          }));
        }
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'donations' }, (payload) => {
        const updated = payload.new as { state?: string; amount: number };
        const oldRow = payload.old as { state?: string };
        if (updated.state === 'success' && oldRow?.state !== 'success') {
          setTotalCollected((prev) => prev + Number(updated.amount));
          setTotalSupporters((prev) => prev + 1);
          setCurrentLevel((prev) => ({
            ...prev,
            collected_amount: Number(prev.collected_amount) + Number(updated.amount),
          }));
        }
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'levels' }, async () => {
        const updatedLevel = await fetchCurrentLevel();
        if (updatedLevel) {
          const typedLevel = updatedLevel as Level;
          if (
            typedLevel.level_number === 1 &&
            new Date(typedLevel.deadline).getTime() < new Date('2026-12-12T00:00:00+05:30').getTime()
          ) {
            typedLevel.deadline = LEVEL_1_DEADLINE;
          }
          setCurrentLevel(typedLevel);
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    if (searchParams) {
      const payment = searchParams.get('payment');
      const amount = searchParams.get('amount');
      const txnId = searchParams.get('txnId');
      if (payment === 'success' && amount) {
        setLastDonation(Number(amount));
        if (txnId) setLastTxnId(txnId);
        setShowThankYou(true);
        window.history.replaceState(null, '', '/donation');
      } else if (payment === 'failed') {
        alert('Payment failed or was cancelled. Please try again.');
        window.history.replaceState(null, '', '/donation');
      } else if (payment === 'error') {
        alert('An error occurred while verifying your payment. Please contact support.');
        window.history.replaceState(null, '', '/donation');
      }
    }
  }, [searchParams]);

  function scrollToDonate() {
    document.getElementById('donate')?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <main>
      <ScreenOneDonate
        totalCollected={totalCollected}
        totalSupporters={totalSupporters}
        level={currentLevel}
      />
      <ScreenTwoDetails
        currentLevel={currentLevel}
        totalCollected={totalCollected}
        totalSupporters={totalSupporters}
      />
      <StickyActionBar onDonateClick={scrollToDonate} />

      {showThankYou && (
        <ThankYouModal
          amount={lastDonation}
          transactionId={lastTxnId}
          onClose={() => setShowThankYou(false)}
        />
      )}
    </main>
  );
}

export default function HomeClient(props: HomeClientProps) {
  return (
    <Suspense fallback={null}>
      <HomeContent {...props} />
    </Suspense>
  );
}
