'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import {
  MISSION_END_ISO,
  MISSION_TOTAL_DAYS,
  formatIstShortDate,
  getLevelSchedule,
  getLevelTimingSummary,
} from '@/lib/level-schedule';
import type { Level } from '@/lib/types';

export default function AdminLevels() {
  const [levels, setLevels] = useState<Level[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editCollected, setEditCollected] = useState('');
  const [editDeadline, setEditDeadline] = useState('');
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function fetchLevels() {
    setIsLoading(true);
    const { data, error } = await supabase
      .from('levels')
      .select('*')
      .order('level_number', { ascending: true });

    if (!error && data) {
      setLevels(data as Level[]);
    }
    setIsLoading(false);
  }

  useEffect(() => {
    fetchLevels();
  }, []);

  async function runLevelAction(levelId: string, payload: Record<string, unknown>, successMsg: string) {
    setActionBusyId(levelId);
    setFeedback(null);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) {
        alert('Admin session expired. Please log in again.');
        return;
      }

      const res = await fetch('/donation/api/admin/levels', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ levelId, ...payload }),
      });

      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Failed to update level');
      } else {
        setFeedback(successMsg);
        await fetchLevels();
      }
    } catch {
      alert('Network error updating level.');
    } finally {
      setActionBusyId(null);
    }
  }

  function startEdit(lvl: Level) {
    setEditingId(lvl.id);
    setEditCollected(String(lvl.collected_amount || 0));
    setEditDeadline(lvl.deadline ? new Date(lvl.deadline).toISOString().slice(0, 16) : '');
  }

  async function saveEdit(id: string) {
    await runLevelAction(
      id,
      {
        action: 'edit',
        collected_amount: editCollected,
        deadline: editDeadline ? new Date(editDeadline).toISOString() : undefined,
      },
      'Level updated.'
    );
    setEditingId(null);
    setEditCollected('');
    setEditDeadline('');
  }

  const statusColors: Record<string, { bg: string; text: string }> = {
    active: { bg: '#EBF8FF', text: '#2B6CB0' },
    complete: { bg: '#F0FFF4', text: '#276749' },
    failed: { bg: '#FFF5F5', text: '#C53030' },
    locked: { bg: '#FAF5FF', text: '#6B46C1' },
  };

  if (isLoading) return <div style={{ padding: 40 }}>Loading levels...</div>;

  const missionDaysRemaining = Math.max(
    0,
    Math.ceil((new Date(MISSION_END_ISO).getTime() - Date.now()) / 86_400_000)
  );

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', color: 'var(--navy)', marginBottom: 6, fontSize: 24 }}>
            Level Management &amp; Timers
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 14, margin: 0 }}>
            Naya level start karne ya fail hone ke baad restart karne par uske allotted days ka fresh timer chalega, lekin Total Mission Deadline fixed rahegi.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchLevels}
          style={{ padding: '8px 16px', fontSize: 13, background: 'var(--navy)', color: 'white', border: 'none', borderRadius: 6, cursor: 'pointer' }}
        >
          ↻ Refresh
        </button>
      </div>

      {/* Fixed Mission Deadline Banner */}
      <div
        style={{
          background: '#EBF8FF',
          border: '1px solid #90CDF4',
          color: '#1A365D',
          padding: '12px 16px',
          borderRadius: 10,
          marginBottom: 18,
          fontSize: 13,
          display: 'flex',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 8,
        }}
      >
        <span>
          🏁 <strong>Fixed Total Mission Deadline:</strong> {formatIstShortDate(MISSION_END_ISO)} ({MISSION_TOTAL_DAYS} Days / ~6.5 Months Total — Auto-capped, never extends)
        </span>
        <strong>{missionDaysRemaining} days remaining overall</strong>
      </div>

      {feedback && (
        <div
          style={{
            background: '#F0FFF4',
            border: '1px solid #9AE6B4',
            color: '#22543D',
            padding: '10px 14px',
            borderRadius: 8,
            marginBottom: 16,
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          {feedback}
        </div>
      )}

      {/* Stats Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 12, marginBottom: 20 }}>
        {['active', 'complete', 'failed', 'locked'].map((status) => {
          const count = levels.filter((l) => l.status === status).length;
          const colors = statusColors[status];
          return (
            <div key={status} style={{ background: 'white', padding: 14, borderRadius: 8, border: '1px solid var(--border)', textAlign: 'center' }}>
              <div style={{ fontSize: 22, fontWeight: 700, color: colors.text }}>{count}</div>
              <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 1, color: 'var(--text-muted)', marginTop: 4 }}>{status}</div>
            </div>
          );
        })}
      </div>

      {/* Levels Table */}
      <div style={{ background: 'white', borderRadius: 12, border: '1px solid var(--border)', overflowX: 'auto' }}>
        <table style={{ width: '100%', minWidth: 880, borderCollapse: 'collapse', fontSize: 13.5 }}>
          <thead>
            <tr style={{ background: 'var(--off-white)', borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
              <th style={{ padding: 14, fontWeight: 600, color: 'var(--navy)', width: 44 }}>#</th>
              <th style={{ padding: 14, fontWeight: 600, color: 'var(--navy)' }}>Level &amp; Window</th>
              <th style={{ padding: 14, fontWeight: 600, color: 'var(--navy)' }}>Target / Collected</th>
              <th style={{ padding: 14, fontWeight: 600, color: 'var(--navy)' }}>Original Target &amp; Delay</th>
              <th style={{ padding: 14, fontWeight: 600, color: 'var(--navy)' }}>Live Deadline</th>
              <th style={{ padding: 14, fontWeight: 600, color: 'var(--navy)' }}>Status</th>
              <th style={{ padding: 14, fontWeight: 600, color: 'var(--navy)' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {levels.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)' }}>
                  No levels found. Run seed_levels.sql in Supabase.
                </td>
              </tr>
            ) : (
              levels.map((lvl) => {
                const colors = statusColors[lvl.status] || statusColors.locked;
                const progress = lvl.target_amount > 0 ? Math.min((lvl.collected_amount / lvl.target_amount) * 100, 100) : 0;
                const isEditing = editingId === lvl.id;
                const isBusy = actionBusyId === lvl.id;
                const sched = getLevelSchedule(lvl.level_number);
                const timing = getLevelTimingSummary(lvl);

                return (
                  <tr key={lvl.id} style={{ borderBottom: '1px solid var(--border)', background: isEditing ? '#FFFFF0' : 'transparent' }}>
                    <td style={{ padding: 14, color: 'var(--text-muted)', fontWeight: 600 }}>{lvl.level_number}</td>
                    <td style={{ padding: 14 }}>
                      <div style={{ fontWeight: 600, color: 'var(--navy)' }}>{lvl.name}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        {lvl.hindi_name} · <strong>{sched.durationDays} {sched.durationDays === 1 ? 'day' : 'days'}</strong> window
                      </div>
                    </td>
                    <td style={{ padding: 14 }}>
                      {isEditing ? (
                        <input
                          type="number"
                          value={editCollected}
                          onChange={(e) => setEditCollected(e.target.value)}
                          style={{ width: 100, padding: '6px 8px', border: '1px solid var(--gold)', borderRadius: 4, fontSize: 13 }}
                        />
                      ) : (
                        <div>
                          <div style={{ fontWeight: 600, color: 'var(--navy)' }}>
                            ₹{Number(lvl.collected_amount || 0).toLocaleString('en-IN')} / ₹{Number(lvl.target_amount).toLocaleString('en-IN')}
                          </div>
                          <div style={{ height: 4, background: '#EDF2F7', borderRadius: 2, marginTop: 4, width: 90 }}>
                            <div style={{ height: '100%', width: `${progress}%`, background: progress >= 100 ? '#48BB78' : 'var(--gold)', borderRadius: 2 }} />
                          </div>
                        </div>
                      )}
                    </td>
                    <td style={{ padding: 14, fontSize: 12 }}>
                      <div style={{ color: 'var(--navy)', fontWeight: 500 }}>{timing.plannedDateLabel}</div>
                      {lvl.status !== 'complete' && (
                        <span
                          style={{
                            display: 'inline-block',
                            marginTop: 3,
                            fontSize: 10.5,
                            fontWeight: 600,
                            padding: '2px 6px',
                            borderRadius: 4,
                            background: timing.isBehind ? '#FFF5F5' : '#F0FFF4',
                            color: timing.isBehind ? '#C53030' : '#276749',
                          }}
                        >
                          {timing.delayBadgeText}
                        </span>
                      )}
                    </td>
                    <td style={{ padding: 14, fontSize: 12, color: 'var(--text-muted)' }}>
                      {isEditing ? (
                        <input
                          type="datetime-local"
                          value={editDeadline}
                          onChange={(e) => setEditDeadline(e.target.value)}
                          style={{ padding: '6px 8px', border: '1px solid var(--gold)', borderRadius: 4, fontSize: 12 }}
                        />
                      ) : (
                        <div>
                          <div>
                            {lvl.deadline
                              ? new Date(lvl.deadline).toLocaleString('en-IN', {
                                  timeZone: 'Asia/Kolkata',
                                  month: 'short',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })
                              : '—'}
                          </div>
                          {lvl.status === 'active' && (
                            <div style={{ fontSize: 10.5, color: '#2B6CB0' }}>
                              Started: {timing.startedDateLabel}
                            </div>
                          )}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: 14 }}>
                      <span
                        style={{
                          padding: '4px 10px',
                          borderRadius: 4,
                          fontSize: 11,
                          textTransform: 'uppercase',
                          fontWeight: 600,
                          background: colors.bg,
                          color: colors.text,
                        }}
                      >
                        {lvl.status}
                      </span>
                    </td>
                    <td style={{ padding: 14 }}>
                      {isEditing ? (
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => saveEdit(lvl.id)}
                            style={{ padding: '6px 12px', fontSize: 12, background: '#48BB78', color: 'white', border: 'none', borderRadius: 4, cursor: 'pointer' }}
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            style={{ padding: '6px 12px', fontSize: 12, background: 'white', border: '1px solid var(--border)', borderRadius: 4, cursor: 'pointer' }}
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => startEdit(lvl)}
                            style={{ padding: '5px 9px', fontSize: 11, background: 'white', border: '1px solid var(--border)', borderRadius: 4, cursor: 'pointer' }}
                          >
                            ✏️ Edit
                          </button>

                          {lvl.status !== 'active' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                runLevelAction(
                                  lvl.id,
                                  { action: 'activate' },
                                  `Level ${lvl.level_number} (${lvl.name}) started with a fresh ${sched.durationDays}-day timer!`
                                )
                              }
                              style={{ padding: '5px 9px', fontSize: 11, background: '#EBF8FF', color: '#2B6CB0', border: '1px solid #BEE3F8', borderRadius: 4, cursor: 'pointer', fontWeight: 600 }}
                            >
                              ▶ Start (+{sched.durationDays}d)
                            </button>
                          )}

                          {lvl.status === 'active' && (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  runLevelAction(
                                    lvl.id,
                                    { action: 'complete_and_next' },
                                    `Level ${lvl.level_number} marked complete & next level started with fresh timer!`
                                  )
                                }
                                style={{ padding: '5px 9px', fontSize: 11, background: '#F0FFF4', color: '#276749', border: '1px solid #C6F6D5', borderRadius: 4, cursor: 'pointer', fontWeight: 600 }}
                              >
                                ✅ Complete &amp; Next
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  runLevelAction(
                                    lvl.id,
                                    { action: 'fail_and_restart' },
                                    `Level ${lvl.level_number} failed attempt logged & restarted freshly for ${sched.durationDays} days!`
                                  )
                                }
                                style={{ padding: '5px 9px', fontSize: 11, background: '#FFF5F5', color: '#C53030', border: '1px solid #FEB2B2', borderRadius: 4, cursor: 'pointer', fontWeight: 600 }}
                              >
                                🔄 Fail &amp; Restart (+{sched.durationDays}d)
                              </button>
                            </>
                          )}

                          {lvl.status === 'failed' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                runLevelAction(
                                  lvl.id,
                                  { action: 'fail_and_restart' },
                                  `Level ${lvl.level_number} restarted with fresh ${sched.durationDays}-day timer!`
                                )
                              }
                              style={{ padding: '5px 9px', fontSize: 11, background: '#FEFCBF', color: '#975A16', border: '1px solid #F6E05E', borderRadius: 4, cursor: 'pointer', fontWeight: 600 }}
                            >
                              🔄 Retry (+{sched.durationDays}d)
                            </button>
                          )}

                          {lvl.status !== 'locked' && lvl.status !== 'complete' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                runLevelAction(
                                  lvl.id,
                                  { action: 'fail_only' },
                                  `Level ${lvl.level_number} marked failed.`
                                )
                              }
                              style={{ padding: '5px 9px', fontSize: 11, background: 'white', color: '#C53030', border: '1px solid #FED7D7', borderRadius: 4, cursor: 'pointer' }}
                            >
                              ❌ Fail
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
