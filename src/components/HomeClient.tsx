'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import ScreenOneDonate from '@/components/ScreenOneDonate';
import ScreenTwoDetails from '@/components/ScreenTwoDetails';
import StickyActionBar from '@/components/StickyActionBar';
import AudioPlayer from '@/components/AudioPlayer';
import ThankYouModal from '@/components/ThankYouModal';
import ExitIntentPopup from '@/components/ExitIntentPopup';
import {
  LeftWallSidebar,
  RightInterestingSidebar,
  type WallSupporter,
} from '@/components/SidePanels';
import { supabase, fetchCurrentLevel } from '@/lib/supabase';
import { parseMessageAndProof } from '@/lib/proof';
import type { ActivityFeedItem, Level } from '@/lib/types';

interface HomeClientProps {
  initialLevel: Level;
  initialTotalCollected: number;
  initialTotalSupporters: number;
  initialSupporters: WallSupporter[];
  initialFeed: ActivityFeedItem[];
}

function HomeContent({
  initialLevel,
  initialTotalCollected,
  initialTotalSupporters,
  initialSupporters,
  initialFeed,
}: HomeClientProps) {
  const searchParams = useSearchParams();
  const [totalCollected, setTotalCollected] = useState(initialTotalCollected);
  const [totalSupporters, setTotalSupporters] = useState(initialTotalSupporters);
  const [currentLevel, setCurrentLevel] = useState<Level>(initialLevel);
  const [supporters, setSupporters] = useState<WallSupporter[]>(initialSupporters);
  const [feed, setFeed] = useState<ActivityFeedItem[]>(initialFeed);
  const [showThankYou, setShowThankYou] = useState(false);
  const [lastDonation, setLastDonation] = useState(0);
  const [lastTxnId, setLastTxnId] = useState<string | undefined>(undefined);
  const [focusCustomSignal, setFocusCustomSignal] = useState(0);

  useEffect(() => {
    const channel = supabase
      .channel('public_updates')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'donations' }, (payload) => {
        const raw = payload.new as WallSupporter & { state?: string; is_public?: boolean };
        if (raw.state === 'success') {
          const isAnon = raw.is_public === false;
          const sanitized: WallSupporter = {
            ...raw,
            name: isAnon ? 'Anonymous Supporter' : raw.name,
            selfie_url: isAnon ? null : raw.selfie_url,
            message: parseMessageAndProof(raw.message).text || null,
          };
          setTotalCollected((prev) => prev + Number(raw.amount));
          setTotalSupporters((prev) => prev + 1);
          setCurrentLevel((prev) => ({
            ...prev,
            collected_amount: Number(prev.collected_amount) + Number(raw.amount),
          }));
          setSupporters((prev) => (prev.some((x) => x.id === sanitized.id) ? prev : [sanitized, ...prev]));
        }
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'donations' }, (payload) => {
        const raw = payload.new as WallSupporter & { state?: string; is_public?: boolean };
        const oldRow = payload.old as { state?: string };
        if (raw.state === 'success' && oldRow?.state !== 'success') {
          const isAnon = raw.is_public === false;
          const sanitized: WallSupporter = {
            ...raw,
            name: isAnon ? 'Anonymous Supporter' : raw.name,
            selfie_url: isAnon ? null : raw.selfie_url,
            message: parseMessageAndProof(raw.message).text || null,
          };
          setTotalCollected((prev) => prev + Number(raw.amount));
          setTotalSupporters((prev) => prev + 1);
          setCurrentLevel((prev) => ({
            ...prev,
            collected_amount: Number(prev.collected_amount) + Number(raw.amount),
          }));
          setSupporters((prev) => (prev.some((x) => x.id === sanitized.id) ? prev : [sanitized, ...prev]));
        }
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'activity_feed' }, (payload) => {
        const newFeedItem = payload.new as ActivityFeedItem;
        setFeed((prev) => [newFeedItem, ...prev].slice(0, 8));
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'levels' }, async () => {
        const updatedLevel = await fetchCurrentLevel();
        if (updatedLevel) {
          setCurrentLevel(updatedLevel as Level);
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

  async function handleLevelExpire() {
    try {
      const res = await fetch('/donation/api/levels/check', { method: 'POST' });
      const data = await res.json();
      if (res.ok && data.level) {
        setCurrentLevel(data.level as Level);
      }
    } catch {
      // Non-blocking fallback
    }
  }

  function scrollToCustomDonate() {
    setFocusCustomSignal((n) => n + 1);
    const el = document.getElementById('custom-amount-input');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => el.focus(), 350);
    } else {
      document.getElementById('donate')?.scrollIntoView({ behavior: 'smooth' });
    }
  }

  return (
    <main>
      <div className="page-shell">
        <aside className="side-panel-col">
          <LeftWallSidebar supporters={supporters} />
        </aside>

        <div style={{ minWidth: 0 }}>
          <ScreenOneDonate
            totalCollected={totalCollected}
            totalSupporters={totalSupporters}
            level={currentLevel}
            focusCustomSignal={focusCustomSignal}
            onLevelExpire={handleLevelExpire}
          />
          <ScreenTwoDetails
            currentLevel={currentLevel}
            totalCollected={totalCollected}
            totalSupporters={totalSupporters}
            supporters={supporters}
          />
        </div>

        <aside className="side-panel-col">
          <RightInterestingSidebar
            supporters={supporters}
            feed={feed}
            level={currentLevel}
            totalCollected={totalCollected}
          />
        </aside>
      </div>

      <AudioPlayer />
      <StickyActionBar onDonateClick={scrollToCustomDonate} />
      <ExitIntentPopup />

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
