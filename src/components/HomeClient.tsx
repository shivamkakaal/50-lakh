'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import HeroSection from '@/components/HeroSection';
import StorySection from '@/components/StorySection';
import LevelProgress from '@/components/LevelProgress';
import DonationWidget from '@/components/DonationWidget';
import ServicesSection from '@/components/ServicesSection';
import ActivityFeed from '@/components/ActivityFeed';
import ThankYouModal from '@/components/ThankYouModal';
import TrustFooter, { type Withdrawal } from '@/components/TrustFooter';
import AudioPlayer from '@/components/AudioPlayer';
import StickyActionBar from '@/components/StickyActionBar';
import LiveCounter from '@/components/LiveCounter';
import SupporterGallery, { type Supporter } from '@/components/SupporterGallery';
import DailyLogs from '@/components/DailyLogs';
import ExitIntentPopup from '@/components/ExitIntentPopup';
import { supabase, fetchCurrentLevel, insertDonation } from '@/lib/supabase';
import { LEVEL_1_DEADLINE, MOCK_STREAK_DAY } from '@/lib/constants';
import type { Level, ActivityFeedItem } from '@/lib/types';

interface CreatorLog {
  id: string;
  log_date: string;
  video_url: string;
  update_text: string;
  personal_earnings: number;
  daily_donations: number;
  streak_day: number;
}

interface HomeClientProps {
  initialLevel: Level;
  initialFeed: ActivityFeedItem[];
  initialTotalCollected: number;
  initialTotalSupporters: number;
  initialLogs: CreatorLog[];
  initialSupporters: Supporter[];
  initialWithdrawals: Withdrawal[];
}

function HomeContent({
  initialLevel,
  initialFeed,
  initialTotalCollected,
  initialTotalSupporters,
  initialLogs,
  initialSupporters,
  initialWithdrawals,
}: HomeClientProps) {
  const searchParams = useSearchParams();
  const [totalCollected, setTotalCollected] = useState(initialTotalCollected);
  const [totalSupporters, setTotalSupporters] = useState(initialTotalSupporters);
  const [currentLevel, setCurrentLevel] = useState<Level>(initialLevel);
  const [activityFeed, setActivityFeed] = useState<ActivityFeedItem[]>(initialFeed);
  const [showThankYou, setShowThankYou] = useState(false);
  const [lastDonation, setLastDonation] = useState(0);
  const [lastTxnId, setLastTxnId] = useState<string | undefined>(undefined);
  const [recentDonors, setRecentDonors] = useState<{ name: string; amount: number }[]>([]);

  useEffect(() => {
    const channel = supabase
      .channel('public_updates')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'donations' }, (payload) => {
        const newDonation = payload.new as { state?: string; amount: number; name?: string };
        if (newDonation.state === 'success') {
          setTotalCollected((prev) => prev + Number(newDonation.amount));
          setTotalSupporters((prev) => prev + 1);
          setCurrentLevel((prev) => ({
            ...prev,
            collected_amount: Number(prev.collected_amount) + Number(newDonation.amount),
          }));
          setRecentDonors((prev) =>
            [{ name: newDonation.name || 'Anonymous Supporter', amount: Number(newDonation.amount) }, ...prev].slice(0, 5)
          );
        }
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'donations' }, (payload) => {
        const updated = payload.new as { state?: string; amount: number; name?: string };
        const oldRow = payload.old as { state?: string };
        if (updated.state === 'success' && oldRow?.state !== 'success') {
          setTotalCollected((prev) => prev + Number(updated.amount));
          setTotalSupporters((prev) => prev + 1);
          setCurrentLevel((prev) => ({
            ...prev,
            collected_amount: Number(prev.collected_amount) + Number(updated.amount),
          }));
          setRecentDonors((prev) =>
            [{ name: updated.name || 'Anonymous Supporter', amount: Number(updated.amount) }, ...prev].slice(0, 5)
          );
        }
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'activity_feed' }, (payload) => {
        const newFeedItem = payload.new as ActivityFeedItem;
        setActivityFeed((prev) => [newFeedItem, ...prev].slice(0, 10));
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
        const numAmount = Number(amount);
        setLastDonation(numAmount);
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

  async function handleDonationComplete(amount: number) {
    const txnId = await insertDonation(amount, currentLevel.id, 'Supporter');
    setLastDonation(amount);
    if (txnId) setLastTxnId(txnId);
    setShowThankYou(true);
  }

  return (
    <>
      <LiveCounter totalCollected={totalCollected} recentDonors={recentDonors} />
      <HeroSection
        totalCollected={totalCollected}
        totalSupporters={totalSupporters}
        streakDay={MOCK_STREAK_DAY}
        onSupportClick={scrollToDonate}
      />
      <StorySection />
      <LevelProgress level={currentLevel} />
      <DonationWidget
        onDonationComplete={handleDonationComplete}
        levelName={currentLevel.name}
        levelId={currentLevel.id !== 'mock-level-1' ? currentLevel.id : undefined}
        totalCollected={totalCollected}
      />
      <ServicesSection />
      <DailyLogs initialLogs={initialLogs} />
      <SupporterGallery initialSupporters={initialSupporters} />
      <ActivityFeed items={activityFeed} />
      <TrustFooter initialWithdrawals={initialWithdrawals} />
      <ExitIntentPopup />

      <AudioPlayer />
      <StickyActionBar onSupportClick={scrollToDonate} />

      {showThankYou && (
        <ThankYouModal
          amount={lastDonation}
          transactionId={lastTxnId}
          onClose={() => setShowThankYou(false)}
        />
      )}
    </>
  );
}

export default function HomeClient(props: HomeClientProps) {
  return (
    <Suspense fallback={null}>
      <HomeContent {...props} />
    </Suspense>
  );
}
