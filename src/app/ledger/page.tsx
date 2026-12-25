'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { parseMessageAndProof } from '@/lib/proof';
import Link from 'next/link';

interface Donation {
  id: string;
  amount: number;
  name: string | null;
  created_at: string;
  upi_transaction_id: string;
  is_public: boolean;
  state?: string;
  message?: string | null;
}

interface Withdrawal {
  id: string;
  amount: number;
  purpose: string;
  withdrawal_date: string;
  proof_image_url?: string;
}

export default function LedgerPage() {
  const [donations, setDonations] = useState<Donation[]>([]);
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [filteredDonations, setFilteredDonations] = useState<Donation[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Interactive States
  const [searchQuery, setSearchQuery] = useState('');
  const [amountFilter, setAmountFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [currentPage, setCurrentPage] = useState(1);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [realtimeNotification, setRealtimeNotification] = useState<string | null>(null);

  const ITEMS_PER_PAGE = 10;

  useEffect(() => {
    async function loadLedgerData() {
      try {
        const [donRes, withRes] = await Promise.all([
          supabase
            .from('donations')
            .select('id, amount, name, created_at, upi_transaction_id, is_public, state, message')
            .order('created_at', { ascending: false }),
          supabase
            .from('withdrawals')
            .select('id, amount, purpose, withdrawal_date, proof_image_url')
            .order('withdrawal_date', { ascending: false }),
        ]);

        if (donRes.error) throw donRes.error;

        const successfulDonations = (donRes.data || []).filter((d) => !d.state || d.state === 'success');
        setDonations(successfulDonations);

        if (!withRes.error && withRes.data) {
          setWithdrawals(withRes.data);
        }
      } catch (err) {
        console.error('Error loading ledger:', err);
      } finally {
        setIsLoading(false);
      }
    }

    loadLedgerData();

    const channel = supabase
      .channel('ledger_realtime')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'donations' }, (payload) => {
        const newDon = payload.new as Donation;
        if (!newDon.state || newDon.state === 'success') {
          setDonations((prev) => {
            if (prev.some((d) => d.id === newDon.id)) return prev;
            setRealtimeNotification(`✨ Naya support: ₹${newDon.amount.toLocaleString('en-IN')} abhi aaya!`);
            setTimeout(() => setRealtimeNotification(null), 5000);
            return [newDon, ...prev];
          });
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    let result = [...donations];

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter((d) => {
        const nameMatch = d.name?.toLowerCase().includes(query) || (!d.is_public && 'anonymous'.includes(query));
        const txnMatch = d.upi_transaction_id?.toLowerCase().includes(query);
        return nameMatch || txnMatch;
      });
    }

    if (amountFilter !== 'all') {
      result = result.filter((d) => {
        if (amountFilter === 'large') return d.amount >= 500;
        if (amountFilter === 'medium') return d.amount >= 49 && d.amount < 500;
        if (amountFilter === 'small') return d.amount < 49;
        return true;
      });
    }

    result.sort((a, b) => {
      if (sortBy === 'newest') return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      if (sortBy === 'oldest') return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      if (sortBy === 'highest') return b.amount - a.amount;
      if (sortBy === 'lowest') return a.amount - b.amount;
      return 0;
    });

    setFilteredDonations(result);
    setCurrentPage(1);
  }, [donations, searchQuery, amountFilter, sortBy]);

  const totalItems = filteredDonations.length;
  const totalPages = Math.ceil(totalItems / ITEMS_PER_PAGE) || 1;
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const paginatedDonations = filteredDonations.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  const totalVolume = donations.reduce((acc, curr) => acc + Number(curr.amount), 0);
  const totalWithdrawn = withdrawals.reduce((acc, curr) => acc + Number(curr.amount), 0);
  const totalSupporters = donations.length;
  const topContribution = donations.length ? Math.max(...donations.map((d) => Number(d.amount))) : 0;

  const latestUsagePurpose = withdrawals[0]?.purpose || 'Loan ki kist (EMI) / Mission Fund';

  const maskTxn = (txnId: string) => {
    if (!txnId) return 'N/A';
    if (txnId.length <= 8) return txnId;
    return txnId.substring(0, 4) + '••••' + txnId.substring(txnId.length - 4);
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <main style={{ minHeight: '100vh', background: 'var(--navy)', color: 'white', padding: '32px 16px', position: 'relative' }}>
      {realtimeNotification && (
        <div
          style={{
            position: 'fixed',
            top: '20px',
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'linear-gradient(135deg, var(--gold) 0%, var(--gold-dark) 100%)',
            color: 'var(--navy)',
            padding: '12px 24px',
            borderRadius: '9999px',
            fontWeight: 'bold',
            boxShadow: 'var(--shadow-gold)',
            zIndex: 1100,
            fontSize: '14px',
          }}
        >
          {realtimeNotification}
        </div>
      )}

      <div className="container" style={{ maxWidth: '900px', margin: '0 auto', padding: '0 8px' }}>
        <Link
          href="/"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            color: 'var(--gold)',
            textDecoration: 'none',
            marginBottom: '24px',
            fontSize: '14px',
            fontWeight: 600,
          }}
        >
          ← Mission Dashboard par wapas jayein
        </Link>

        {/* Header */}
        <div style={{ marginBottom: '32px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '10px' }}>
            <img
              src="/donation/logo.png"
              alt="Mission 50 Lakh Logo"
              style={{ width: 46, height: 46, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}
            />
            <div>
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '11px',
                  textTransform: 'uppercase',
                  letterSpacing: '2px',
                  color: 'var(--gold-dark)',
                  display: 'block',
                  marginBottom: '4px',
                }}
              >
                100% Financial Transparency · Shivam Gupta (Kathua, J&amp;K)
              </span>
              <h1 style={{ fontSize: 'clamp(24px, 6vw, 38px)', color: 'var(--gold)', margin: 0, fontFamily: 'var(--font-display)', fontWeight: 700 }}>
                Public Transaction Ledger
              </h1>
            </div>
          </div>
          <p style={{ color: 'rgba(255,255,255,0.75)', fontSize: '15px', lineHeight: 1.6, maxWidth: '700px' }}>
            Har ek rupaya jo ₹50 Lakh loan chukane ke liye aata hai, uska poora hisaab yahan transparent tareeke se dikhaya jata hai.
            Koi chhupa nahi, koi nakli nahi.
          </p>
        </div>

        {/* Summary Cards */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))',
            gap: '12px',
            marginBottom: '28px',
          }}
        >
          <div className="card-glass" style={{ padding: '16px', border: '1px solid rgba(255,213,79,0.15)', background: 'rgba(255,255,255,0.02)' }}>
            <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: '1px', display: 'block', marginBottom: '6px' }}>
              Total Collected
            </span>
            <div style={{ fontSize: '22px', fontWeight: 'bold', color: '#48BB78', fontFamily: 'var(--font-display)' }}>
              {isLoading ? '...' : `₹${totalVolume.toLocaleString('en-IN')}`}
            </div>
          </div>

          <div className="card-glass" style={{ padding: '16px', border: '1px solid rgba(255,213,79,0.15)', background: 'rgba(255,255,255,0.02)' }}>
            <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: '1px', display: 'block', marginBottom: '6px' }}>
              Total Supporters
            </span>
            <div style={{ fontSize: '22px', fontWeight: 'bold', color: 'var(--gold)', fontFamily: 'var(--font-display)' }}>
              {isLoading ? '...' : totalSupporters.toLocaleString('en-IN')}
            </div>
          </div>

          <div className="card-glass" style={{ padding: '16px', border: '1px solid rgba(255,213,79,0.15)', background: 'rgba(255,255,255,0.02)' }}>
            <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: '1px', display: 'block', marginBottom: '6px' }}>
              Loan Mein Use Hua
            </span>
            <div style={{ fontSize: '22px', fontWeight: 'bold', color: 'white', fontFamily: 'var(--font-display)' }}>
              {isLoading ? '...' : `₹${totalWithdrawn.toLocaleString('en-IN')}`}
            </div>
          </div>

          <div className="card-glass" style={{ padding: '16px', border: '1px solid rgba(255,213,79,0.15)', background: 'rgba(255,255,255,0.02)' }}>
            <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: '1px', display: 'block', marginBottom: '6px' }}>
              Highest Support
            </span>
            <div style={{ fontSize: '22px', fontWeight: 'bold', color: 'var(--gold-dark)', fontFamily: 'var(--font-display)' }}>
              {isLoading ? '...' : `₹${topContribution.toLocaleString('en-IN')}`}
            </div>
          </div>
        </div>

        {/* Filters */}
        <div
          style={{
            background: 'var(--navy-mid)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '12px',
            padding: '16px',
            marginBottom: '20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
          }}
        >
          <div className="ledger-controls-grid">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '11px', color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Search Transactions
              </label>
              <input
                type="text"
                placeholder="Naam ya Txn ID se search karein..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  width: '100%',
                  padding: '12px 14px',
                  background: 'var(--navy)',
                  border: '1px solid rgba(255,255,255,0.15)',
                  color: 'white',
                  borderRadius: '8px',
                  outline: 'none',
                  fontSize: '14px',
                }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '11px', color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Filter
                </label>
                <select
                  value={amountFilter}
                  onChange={(e) => setAmountFilter(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px',
                    background: 'var(--navy)',
                    border: '1px solid rgba(255,255,255,0.15)',
                    color: 'white',
                    borderRadius: '8px',
                    outline: 'none',
                    fontSize: '14px',
                  }}
                >
                  <option value="all">All Amounts</option>
                  <option value="large">₹500+</option>
                  <option value="medium">₹49 – ₹499</option>
                  <option value="small">₹1 – ₹48</option>
                </select>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '11px', color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Sort By
                </label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px',
                    background: 'var(--navy)',
                    border: '1px solid rgba(255,255,255,0.15)',
                    color: 'white',
                    borderRadius: '8px',
                    outline: 'none',
                    fontSize: '14px',
                  }}
                >
                  <option value="newest">Latest Date</option>
                  <option value="oldest">Oldest Date</option>
                  <option value="highest">Highest Amount</option>
                  <option value="lowest">Lowest Amount</option>
                </select>
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '13px',
              color: 'rgba(255,255,255,0.5)',
              borderTop: '1px solid rgba(255,255,255,0.06)',
              paddingTop: '10px',
            }}
          >
            <span>{totalItems} transactions dikh rahe hain</span>
            {(searchQuery || amountFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setAmountFilter('all');
                  setSortBy('newest');
                }}
                style={{ background: 'none', border: 'none', color: 'var(--gold)', cursor: 'pointer', fontSize: '13px', textDecoration: 'underline' }}
              >
                Clear Filters
              </button>
            )}
          </div>
        </div>

        {/* Ledger Table: Date | Naam | Amount | Kahan use hua */}
        <div
          style={{
            background: 'var(--navy-mid)',
            borderRadius: '12px',
            overflow: 'hidden',
            border: '1px solid rgba(255,255,255,0.08)',
            boxShadow: 'var(--shadow-lg)',
          }}
        >
          {isLoading ? (
            <div style={{ padding: '40px', textAlign: 'center' }}>
              <p className="animate-pulse-glow" style={{ color: 'var(--gold)', fontFamily: 'var(--font-display)' }}>
                Ledger load ho raha hai...
              </p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px', minWidth: '560px' }}>
                <thead>
                  <tr style={{ background: 'rgba(0,0,0,0.28)', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                    <th style={{ padding: '14px 16px', color: 'rgba(255,255,255,0.7)', fontWeight: 600 }}>Date</th>
                    <th style={{ padding: '14px 16px', color: 'rgba(255,255,255,0.7)', fontWeight: 600 }}>Naam</th>
                    <th style={{ padding: '14px 16px', color: 'rgba(255,255,255,0.7)', fontWeight: 600 }}>Amount</th>
                    <th style={{ padding: '14px 16px', color: 'rgba(255,255,255,0.7)', fontWeight: 600 }}>Kahan use hua</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedDonations.map((don) => (
                    <tr key={don.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      {/* Date */}
                      <td style={{ padding: '14px 16px', whiteSpace: 'nowrap' }}>
                        <span style={{ fontWeight: 500 }}>
                          {new Date(don.created_at).toLocaleDateString('en-IN', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </span>
                        <br />
                        <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.4)', fontFamily: 'var(--font-mono)' }}>
                          {new Date(don.created_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </td>

                      {/* Naam */}
                      <td style={{ padding: '14px 16px' }}>
                        <div>
                          {don.is_public && don.name ? (
                            <span style={{ fontWeight: 600, color: 'white' }}>{don.name}</span>
                          ) : (
                            <span style={{ fontStyle: 'italic', color: 'rgba(255,255,255,0.5)' }}>👤 Anonymous Supporter</span>
                          )}
                        </div>
                        {don.upi_transaction_id && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'rgba(255,255,255,0.4)' }}>
                              {maskTxn(don.upi_transaction_id)}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopy(don.upi_transaction_id, don.id)}
                              style={{
                                background: 'rgba(255,255,255,0.05)',
                                border: '1px solid rgba(255,255,255,0.1)',
                                borderRadius: '4px',
                                padding: '2px 6px',
                                cursor: 'pointer',
                                fontSize: '10px',
                                color: copiedId === don.id ? '#48BB78' : 'var(--gold)',
                              }}
                            >
                              {copiedId === don.id ? '✓' : 'Copy'}
                            </button>
                          </div>
                        )}
                      </td>

                      {/* Amount */}
                      <td style={{ padding: '14px 16px', fontWeight: 'bold', color: 'var(--gold)', fontSize: '15px', whiteSpace: 'nowrap' }}>
                        ₹{Number(don.amount).toLocaleString('en-IN')}
                      </td>

                      {/* Kahan use hua */}
                      <td style={{ padding: '14px 16px', color: 'rgba(255,255,255,0.8)', fontSize: '13px' }}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
                          <span
                            style={{
                              display: 'inline-block',
                              background: 'rgba(72,187,120,0.12)',
                              border: '1px solid rgba(72,187,120,0.3)',
                              color: '#68D391',
                              padding: '4px 10px',
                              borderRadius: '9999px',
                              fontSize: '12px',
                            }}
                          >
                            {totalWithdrawn > 0 ? latestUsagePurpose : 'Loan ki kist (EMI) / Mission Fund'}
                          </span>
                          {(() => {
                            const { proofUrl } = parseMessageAndProof(don.message);
                            if (!proofUrl) return null;
                            return (
                              <a
                                href={proofUrl}
                                target="_blank"
                                rel="noreferrer"
                                style={{
                                  display: 'inline-block',
                                  background: 'rgba(212,175,55,0.14)',
                                  border: '1px solid rgba(212,175,55,0.4)',
                                  color: 'var(--gold)',
                                  padding: '3px 9px',
                                  borderRadius: '9999px',
                                  fontSize: '11px',
                                  textDecoration: 'none',
                                  fontWeight: 600,
                                }}
                              >
                                🧾 Proof
                              </a>
                            );
                          })()}
                        </div>
                      </td>
                    </tr>
                  ))}

                  {/* Empty state */}
                  {filteredDonations.length === 0 && (
                    <tr>
                      <td colSpan={4} style={{ padding: '48px 24px', textAlign: 'center', color: 'rgba(255,255,255,0.75)' }}>
                        <span style={{ fontSize: '36px', display: 'block', marginBottom: '12px' }}>🙏</span>
                        <p style={{ fontSize: '16px', color: 'white', marginBottom: '16px', fontFamily: 'var(--font-display)' }}>
                          {donations.length === 0
                            ? 'Abhi koi transaction nahi hai.'
                            : 'Is filter se koi transaction nahi mila.'}
                        </p>
                        {donations.length === 0 && (
                          <Link href="/#donate" className="btn btn-gold" style={{ fontSize: '14px', padding: '10px 22px' }}>
                            Support Karein →
                          </Link>
                        )}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {!isLoading && totalPages > 1 && (
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '16px 20px',
                background: 'rgba(0,0,0,0.15)',
                borderTop: '1px solid rgba(255,255,255,0.06)',
              }}
            >
              <button
                type="button"
                onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                style={{
                  background: currentPage === 1 ? 'rgba(255,255,255,0.02)' : 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '6px',
                  color: currentPage === 1 ? 'rgba(255,255,255,0.3)' : 'white',
                  padding: '8px 16px',
                  cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                  fontSize: '13px',
                  fontWeight: 600,
                }}
              >
                Previous
              </button>

              <span style={{ fontSize: '13px', color: 'rgba(255,255,255,0.6)' }}>
                Page <strong style={{ color: 'white' }}>{currentPage}</strong> of <strong style={{ color: 'white' }}>{totalPages}</strong>
              </span>

              <button
                type="button"
                onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                style={{
                  background: currentPage === totalPages ? 'rgba(255,255,255,0.02)' : 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '6px',
                  color: currentPage === totalPages ? 'rgba(255,255,255,0.3)' : 'white',
                  padding: '8px 16px',
                  cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                  fontSize: '13px',
                  fontWeight: 600,
                }}
              >
                Next
              </button>
            </div>
          )}
        </div>

        {/* Loan Fund Usage History (if withdrawals logged) */}
        {withdrawals.length > 0 && (
          <div style={{ marginTop: '32px' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '20px', color: 'var(--gold)', marginBottom: '14px' }}>
              🧾 Loan / Fund Usage Proofs
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {withdrawals.map((w) => (
                <div
                  key={w.id}
                  style={{
                    background: 'var(--navy-mid)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    borderRadius: '10px',
                    padding: '14px 16px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '12px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, color: 'white', fontSize: '14px' }}>{w.purpose}</div>
                    <div className="mono" style={{ fontSize: '11px', color: 'rgba(255,255,255,0.45)', marginTop: 2 }}>
                      {new Date(w.withdrawal_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span className="mono" style={{ color: '#68D391', fontWeight: 700, fontSize: '15px' }}>
                      ₹{Number(w.amount).toLocaleString('en-IN')}
                    </span>
                    {w.proof_image_url && w.proof_image_url !== 'placeholder_url' && (
                      <a
                        href={w.proof_image_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: 'var(--gold)', fontSize: '12px', textDecoration: 'underline' }}
                      >
                        View Proof
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
