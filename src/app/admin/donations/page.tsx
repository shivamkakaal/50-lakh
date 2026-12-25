'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { parseMessageAndProof } from '@/lib/proof';

interface AdminDonation {
  id: string;
  amount: number;
  name: string | null;
  state?: string | null;
  is_public: boolean;
  upi_transaction_id: string;
  level_id?: string | null;
  selfie_url?: string | null;
  profession?: string | null;
  message?: string | null;
  created_at: string;
  levels?: { name: string } | null;
}

interface AdminLevelOption {
  id: string;
  level_number: number;
  name: string;
  status: string;
}

const QUICK_AMOUNTS = [1, 10, 30, 49, 100, 199, 500, 1000];

export default function AdminDonations() {
  const [donations, setDonations] = useState<AdminDonation[]>([]);
  const [levels, setLevels] = useState<AdminLevelOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Add Direct QR / Manual Payment Form States
  const [showAddForm, setShowAddForm] = useState(true);
  const [amount, setAmount] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [donorName, setDonorName] = useState('');
  const [utr, setUtr] = useState('');
  const [profession, setProfession] = useState('');
  const [message, setMessage] = useState('');
  const [selectedLevelId, setSelectedLevelId] = useState('');
  const [paymentDate, setPaymentDate] = useState('');
  const [statusOption, setStatusOption] = useState<'success' | 'pending'>('success');
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [selfieFile, setSelfieFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitFeedback, setSubmitFeedback] = useState<string | null>(null);

  async function fetchDonations() {
    setIsLoading(true);
    const [donRes, lvlRes] = await Promise.all([
      supabase
        .from('donations')
        .select('*, levels(name)')
        .order('created_at', { ascending: false }),
      supabase
        .from('levels')
        .select('id, level_number, name, status')
        .order('level_number', { ascending: true }),
    ]);

    if (!donRes.error && donRes.data) {
      setDonations(donRes.data as AdminDonation[]);
    }
    if (!lvlRes.error && lvlRes.data) {
      const lvlList = lvlRes.data as AdminLevelOption[];
      setLevels(lvlList);
      if (!selectedLevelId) {
        const active = lvlList.find((l) => l.status === 'active') || lvlList[0];
        if (active) setSelectedLevelId(active.id);
      }
    }
    setIsLoading(false);
  }

  useEffect(() => {
    fetchDonations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function uploadToBucket(file: File, folder: string): Promise<string | null> {
    try {
      const ext = file.name.split('.').pop() || 'png';
      const fileName = `${folder}_${Date.now()}_${Math.floor(Math.random() * 1000)}.${ext}`;
      const filePath = `${folder}/${fileName}`;
      const { error: uploadErr } = await supabase.storage
        .from('donations')
        .upload(filePath, file, { cacheControl: '3600', upsert: false });

      if (uploadErr) {
        console.error('Storage upload error:', uploadErr);
        return null;
      }

      const { data: urlData } = supabase.storage.from('donations').getPublicUrl(filePath);
      return urlData?.publicUrl || null;
    } catch (err) {
      console.error('Upload exception:', err);
      return null;
    }
  }

  async function handleAddQrPayment(e: React.FormEvent) {
    e.preventDefault();
    const numAmount = Number(amount);
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      alert('Kripya sahi amount (₹1 ya zyada) daalein.');
      return;
    }

    setSubmitting(true);
    setSubmitFeedback(null);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        alert('Session expire ho gaya hai. Dobara login karein.');
        setSubmitting(false);
        return;
      }

      let proofUrl: string | null = null;
      if (proofFile) {
        proofUrl = await uploadToBucket(proofFile, 'qr-proofs');
        if (!proofUrl) {
          alert('Screenshot upload fail ho gaya, par payment bina screenshot ke save ki ja sakti hai ya dobara try karein.');
        }
      }

      let selfieUrl: string | null = null;
      if (selfieFile) {
        selfieUrl = await uploadToBucket(selfieFile, 'supporter-selfies');
      }

      const res = await fetch('/donation/api/admin/donations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          amount: numAmount,
          isAnonymous,
          name: donorName.trim(),
          utr: utr.trim(),
          profession: profession.trim(),
          message: message.trim(),
          levelId: selectedLevelId || null,
          paymentDate: paymentDate || null,
          state: statusOption,
          proofUrl,
          selfieUrl,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        alert(`Error: ${data.error || 'Could not save payment'}`);
      } else {
        setSubmitFeedback(
          `✅ ₹${numAmount.toLocaleString('en-IN')} (${isAnonymous ? 'Anonymous' : donorName.trim() || 'UPI Supporter'}) add ho gaya!`
        );
        setAmount('');
        setDonorName('');
        setUtr('');
        setProfession('');
        setMessage('');
        setPaymentDate('');
        setProofFile(null);
        setSelfieFile(null);
        setIsAnonymous(false);
        setStatusOption('success');
        await fetchDonations();
      }
    } catch (err) {
      console.error(err);
      alert('Network error while adding payment.');
    } finally {
      setSubmitting(false);
    }
  }

  async function syncLevelAmount(levelId: string | null | undefined, delta: number) {
    if (!levelId || delta === 0) return;
    const { data: lvl } = await supabase
      .from('levels')
      .select('collected_amount')
      .eq('id', levelId)
      .maybeSingle();
    if (lvl) {
      const nextAmount = Math.max(0, Number(lvl.collected_amount || 0) + delta);
      await supabase.from('levels').update({ collected_amount: nextAmount }).eq('id', levelId);
    }
  }

  async function updateStatus(id: string, newState: string) {
    const targetDonation = donations.find((d) => d.id === id);
    const prevState = targetDonation?.state;

    const { error } = await supabase
      .from('donations')
      .update({ state: newState })
      .eq('id', id);

    if (!error) {
      if (targetDonation) {
        const amt = Number(targetDonation.amount || 0);
        if (newState === 'success' && prevState !== 'success' && amt > 0) {
          const donorLabel =
            targetDonation.is_public && targetDonation.name && targetDonation.name !== 'Anonymous'
              ? targetDonation.name
              : 'Anonymous Supporter';
          await supabase.from('activity_feed').insert([{
            message: `${donorLabel} donated ₹${amt.toLocaleString('en-IN')}`,
            amount: amt,
            event_type: 'donation',
          }]);
          await syncLevelAmount(targetDonation.level_id, amt);
        } else if (prevState === 'success' && newState !== 'success' && amt > 0) {
          await syncLevelAmount(targetDonation.level_id, -amt);
        }
      }
      fetchDonations();
    } else {
      alert('Failed to update status');
    }
  }

  async function togglePublic(d: AdminDonation) {
    const { error } = await supabase
      .from('donations')
      .update({ is_public: !d.is_public })
      .eq('id', d.id);
    if (!error) fetchDonations();
  }

  async function deleteDonation(d: AdminDonation) {
    if (confirm('Are you sure you want to delete this donation record?')) {
      const { error } = await supabase.from('donations').delete().eq('id', d.id);
      if (!error) {
        if (d.state === 'success') {
          await syncLevelAmount(d.level_id, -Number(d.amount || 0));
        }
        fetchDonations();
      }
    }
  }

  if (isLoading) return <div>Loading donations...</div>;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '20px' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', color: 'var(--navy)', marginBottom: '4px', fontSize: '24px' }}>
            Donations &amp; Direct QR Entry
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px', margin: 0 }}>
            Direct QR se aayi payments yahan khud add karein aur sabhi transactions verify karein.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="btn btn-gold"
            style={{ padding: '10px 16px', fontSize: '13px', borderRadius: '8px' }}
          >
            {showAddForm ? '− Hide QR Form' : '+ Add Direct QR Payment'}
          </button>
          <button
            type="button"
            onClick={fetchDonations}
            className="btn"
            style={{ background: 'white', border: '1px solid var(--border)', color: 'var(--navy)', padding: '10px 16px', fontSize: '13px', borderRadius: '8px' }}
          >
            ↻ Refresh
          </button>
        </div>
      </div>

      {/* Add Direct QR / Manual Payment Card */}
      {showAddForm && (
        <form
          onSubmit={handleAddQrPayment}
          style={{
            background: 'white',
            borderRadius: '12px',
            border: '1.5px solid rgba(249, 168, 37, 0.45)',
            padding: '20px',
            marginBottom: '24px',
            boxShadow: 'var(--shadow)',
          }}
        >
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '17px', color: 'var(--navy)', marginBottom: '4px' }}>
            📲 Add Direct QR / Cash Payment
          </h2>
          <p style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginBottom: '16px' }}>
            Sirf <strong>Amount</strong> zaroori hai — naam, anonymous rakhna, UTR, aur screenshot proof sab optional hai.
          </p>

          {submitFeedback && (
            <div style={{ background: '#F0FFF4', border: '1px solid #9AE6B4', color: '#22543D', padding: '10px 14px', borderRadius: '8px', fontSize: '13px', marginBottom: '14px', fontWeight: 600 }}>
              {submitFeedback}
            </div>
          )}

          {/* Quick Amount Pills */}
          <div style={{ marginBottom: '14px' }}>
            <label style={{ display: 'block', fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '6px', fontWeight: 600 }}>
              Amount (₹) *
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '8px' }}>
              {QUICK_AMOUNTS.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setAmount(String(amt))}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '9999px',
                    border: Number(amount) === amt ? '1.5px solid var(--gold-dark)' : '1px solid var(--border)',
                    background: Number(amount) === amt ? 'var(--gold-pale)' : '#F8FAFC',
                    color: 'var(--navy)',
                    fontWeight: 600,
                    fontSize: '12.5px',
                    cursor: 'pointer',
                  }}
                >
                  ₹{amt}
                </button>
              ))}
            </div>
            <input
              type="number"
              min={1}
              step="any"
              required
              placeholder="Amount daalein (jaise 50, 100, 500)"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              style={{ width: '100%', padding: '10px 12px', border: '1px solid var(--border-dark)', borderRadius: '8px', fontSize: '14px', color: 'var(--navy)' }}
            />
          </div>

          {/* Public vs Anonymous Option */}
          <div style={{ marginBottom: '14px', padding: '12px', background: '#F8FAFC', borderRadius: '8px', border: '1px solid var(--border)' }}>
            <label style={{ display: 'block', fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '8px', fontWeight: 600 }}>
              Naam Dikhana Hai Ya Anonymous?
            </label>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setIsAnonymous(false)}
                style={{
                  flex: 1,
                  minWidth: '150px',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  border: !isAnonymous ? '2px solid var(--navy)' : '1px solid var(--border)',
                  background: !isAnonymous ? 'var(--navy)' : 'white',
                  color: !isAnonymous ? 'white' : 'var(--navy)',
                  fontWeight: 600,
                  fontSize: '13px',
                  cursor: 'pointer',
                }}
              >
                👤 Naam Dikhao (Public)
              </button>
              <button
                type="button"
                onClick={() => setIsAnonymous(true)}
                style={{
                  flex: 1,
                  minWidth: '150px',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  border: isAnonymous ? '2px solid var(--navy)' : '1px solid var(--border)',
                  background: isAnonymous ? 'var(--navy)' : 'white',
                  color: isAnonymous ? 'white' : 'var(--navy)',
                  fontWeight: 600,
                  fontSize: '13px',
                  cursor: 'pointer',
                }}
              >
                🕵️ Anonymous Rakho (Naam Chhupao)
              </button>
            </div>
          </div>

          {/* Optional Details Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px', marginBottom: '14px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '6px', fontWeight: 600 }}>
                {isAnonymous ? 'Naam (Optional — Sirf Admin ke liye, Public par Anonymous dikhega)' : 'Supporter Naam (Optional)'}
              </label>
              <input
                type="text"
                placeholder={isAnonymous ? 'Blank chhod sakte hain ya private note' : 'e.g. Rahul Sharma'}
                value={donorName}
                onChange={(e) => setDonorName(e.target.value)}
                maxLength={50}
                style={{ width: '100%', padding: '10px 12px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13.5px', color: 'var(--navy)' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '6px', fontWeight: 600 }}>
                UTR / Reference ID (Optional)
              </label>
              <input
                type="text"
                placeholder="Blank chhodne par auto-generate hoga"
                value={utr}
                onChange={(e) => setUtr(e.target.value)}
                maxLength={40}
                style={{ width: '100%', padding: '10px 12px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13.5px', color: 'var(--navy)' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '6px', fontWeight: 600 }}>
                Kaam / City (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Kathua, Shop Owner"
                value={profession}
                onChange={(e) => setProfession(e.target.value)}
                maxLength={40}
                style={{ width: '100%', padding: '10px 12px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13.5px', color: 'var(--navy)' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '6px', fontWeight: 600 }}>
                Note / Message (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Direct UPI QR Support"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                maxLength={120}
                style={{ width: '100%', padding: '10px 12px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13.5px', color: 'var(--navy)' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '6px', fontWeight: 600 }}>
                Payment Date &amp; Time (Optional)
              </label>
              <input
                type="datetime-local"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                style={{ width: '100%', padding: '10px 12px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13.5px', color: 'var(--navy)' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '6px', fontWeight: 600 }}>
                Level &amp; Status
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: '8px' }}>
                <select
                  value={selectedLevelId}
                  onChange={(e) => setSelectedLevelId(e.target.value)}
                  style={{ width: '100%', padding: '10px 8px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px', color: 'var(--navy)', background: 'white' }}
                >
                  {levels.map((l) => (
                    <option key={l.id} value={l.id}>
                      L{l.level_number}: {l.name}
                    </option>
                  ))}
                </select>
                <select
                  value={statusOption}
                  onChange={(e) => setStatusOption(e.target.value as 'success' | 'pending')}
                  style={{ width: '100%', padding: '10px 8px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px', color: 'var(--navy)', background: 'white' }}
                >
                  <option value="success">Success (Live)</option>
                  <option value="pending">Pending</option>
                </select>
              </div>
            </div>
          </div>

          {/* Optional File Uploads */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px', marginBottom: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '6px', fontWeight: 600 }}>
                Screenshot Proof (Optional)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setProofFile(e.target.files?.[0] || null)}
                style={{ width: '100%', padding: '8px', border: '1px dashed var(--border-dark)', borderRadius: '8px', fontSize: '12.5px', background: '#FAFAFA', color: 'var(--navy)' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '6px', fontWeight: 600 }}>
                Supporter Photo / Selfie (Optional — Wall of Support ke liye)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setSelfieFile(e.target.files?.[0] || null)}
                style={{ width: '100%', padding: '8px', border: '1px dashed var(--border-dark)', borderRadius: '8px', fontSize: '12.5px', background: '#FAFAFA', color: 'var(--navy)' }}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn btn-gold btn-full"
            style={{ padding: '12px 18px', fontSize: '14.5px', borderRadius: '8px' }}
          >
            {submitting ? 'Saving & Updating Totals...' : '✓ Save QR Payment & Update Website'}
          </button>
        </form>
      )}

      {/* Donations Table */}
      <div style={{ background: 'white', borderRadius: '12px', border: '1px solid var(--border)', overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13.5px', minWidth: '720px' }}>
          <thead>
            <tr style={{ background: 'var(--off-white)', borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
              <th style={{ padding: '14px', fontWeight: 600, color: 'var(--navy)' }}>Date</th>
              <th style={{ padding: '14px', fontWeight: 600, color: 'var(--navy)' }}>Supporter</th>
              <th style={{ padding: '14px', fontWeight: 600, color: 'var(--navy)' }}>Amount</th>
              <th style={{ padding: '14px', fontWeight: 600, color: 'var(--navy)' }}>UTR / Proof</th>
              <th style={{ padding: '14px', fontWeight: 600, color: 'var(--navy)' }}>Status</th>
              <th style={{ padding: '14px', fontWeight: 600, color: 'var(--navy)' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {donations.length === 0 ? (
              <tr><td colSpan={6} style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)' }}>No donations found</td></tr>
            ) : donations.map((d) => {
              const parsed = parseMessageAndProof(d.message);
              return (
                <tr key={d.id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '14px', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                    {new Date(d.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{d.levels?.name || 'Level 1'}</div>
                  </td>

                  <td style={{ padding: '14px' }}>
                    <div style={{ fontWeight: 600, color: 'var(--navy)' }}>
                      {d.name || 'Anonymous'}
                    </div>
                    <div style={{ display: 'flex', gap: '6px', marginTop: '3px', alignItems: 'center', flexWrap: 'wrap' }}>
                      <span style={{
                        fontSize: '10px',
                        padding: '1px 6px',
                        borderRadius: '9999px',
                        background: d.is_public ? '#EBF8FF' : '#EDF2F7',
                        color: d.is_public ? '#2B6CB0' : '#4A5568',
                        fontWeight: 600,
                      }}>
                        {d.is_public ? 'Public' : 'Anonymous'}
                      </span>
                      {parsed.text && (
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{parsed.text}</span>
                      )}
                    </div>
                  </td>

                  <td style={{ padding: '14px', fontWeight: 700, color: 'var(--navy)' }}>
                    ₹{Number(d.amount).toLocaleString('en-IN')}
                  </td>

                  <td style={{ padding: '14px', fontFamily: 'monospace', fontSize: '12px', color: 'var(--text-muted)' }}>
                    <div>{d.upi_transaction_id}</div>
                    <div style={{ display: 'flex', gap: '8px', marginTop: '4px', fontFamily: 'sans-serif' }}>
                      {parsed.proofUrl && (
                        <a href={parsed.proofUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#1565C0', fontSize: '11px', fontWeight: 600, textDecoration: 'underline' }}>
                          🧾 Proof
                        </a>
                      )}
                      {d.selfie_url && (
                        <a href={d.selfie_url} target="_blank" rel="noopener noreferrer" style={{ color: '#2E7D32', fontSize: '11px', fontWeight: 600, textDecoration: 'underline' }}>
                          📸 Photo
                        </a>
                      )}
                    </div>
                  </td>

                  <td style={{ padding: '14px' }}>
                    <span style={{
                      padding: '4px 8px', borderRadius: '4px', fontSize: '11px', textTransform: 'uppercase', fontWeight: 600,
                      background: d.state === 'success' ? '#F0FFF4' : d.state === 'failed' ? '#FFF5F5' : '#FFFBEB',
                      color: d.state === 'success' ? '#276749' : d.state === 'failed' ? '#C53030' : '#744210',
                    }}>
                      {d.state || 'pending'}
                    </span>
                  </td>

                  <td style={{ padding: '14px' }}>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      {d.state !== 'success' && (
                        <button onClick={() => updateStatus(d.id, 'success')} style={{ padding: '5px 10px', fontSize: '11.5px', background: 'var(--navy)', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Mark Success</button>
                      )}
                      {d.state !== 'failed' && (
                        <button onClick={() => updateStatus(d.id, 'failed')} style={{ padding: '5px 10px', fontSize: '11.5px', background: 'white', border: '1px solid var(--border)', borderRadius: '4px', cursor: 'pointer', color: 'var(--navy)' }}>Mark Failed</button>
                      )}
                      <button onClick={() => togglePublic(d)} style={{ padding: '5px 10px', fontSize: '11.5px', background: '#F8FAFC', border: '1px solid var(--border)', borderRadius: '4px', cursor: 'pointer', color: 'var(--navy)' }}>
                        {d.is_public ? 'Make Anon' : 'Make Public'}
                      </button>
                      <button onClick={() => deleteDonation(d)} style={{ padding: '5px 10px', fontSize: '11.5px', background: '#FFF5F5', color: '#E53E3E', border: '1px solid #FC8181', borderRadius: '4px', cursor: 'pointer' }}>Delete</button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
