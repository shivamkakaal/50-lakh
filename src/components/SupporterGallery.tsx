'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { getWhatsAppUrl } from '@/lib/constants';

export interface Supporter {
  name: string;
  amount: number;
  selfie_url: string;
  created_at: string;
  profession?: string;
  message?: string;
}

interface SupporterGalleryProps {
  initialSupporters?: Supporter[];
}

export default function SupporterGallery({ initialSupporters }: SupporterGalleryProps) {
  const [supporters, setSupporters] = useState<Supporter[]>(initialSupporters || []);

  useEffect(() => {
    async function fetchSupporters() {
      const { data, error } = await supabase
        .from('donations')
        .select('name, amount, selfie_url, created_at, profession, message')
        .not('selfie_url', 'is', null)
        .eq('state', 'success')
        .order('created_at', { ascending: false })
        .limit(5);

      if (!error && data) {
        setSupporters(data as Supporter[]);
      }
    }

    if (!initialSupporters) {
      fetchSupporters();
    }

    // Listen for new selfies in realtime
    const channel = supabase
      .channel('selfie_updates')
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'donations' }, (payload) => {
        const updated = payload.new;
        if (updated.selfie_url && updated.state === 'success') {
          setSupporters(prev => {
            const newEntry = {
              name: updated.name || 'Anonymous',
              amount: Number(updated.amount),
              selfie_url: updated.selfie_url,
              created_at: updated.created_at,
              profession: updated.profession,
              message: updated.message
            };
            return [newEntry, ...prev].slice(0, 5);
          });
        }
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [initialSupporters]);

  const whatsappPhotoUrl = getWhatsAppUrl(
    'Hi Shivam, main Mission 50 Lakh ka supporter hoon. Wall of Love ke liye apna naam aur photo bhej raha/rahi hoon:'
  );

  if (supporters.length === 0) {
    return (
      <section className="section" style={{ background: 'var(--navy)' }} id="supporter-gallery">
        <div className="container" style={{ textAlign: 'center' }}>
          <span className="section-label">Wall of Love</span>
          <h2 className="section-title">Supporter Gallery</h2>
          <div className="section-divider" style={{ margin: '0 auto' }} />
          <div style={{ marginTop: '32px', padding: '28px 20px', background: 'rgba(255,255,255,0.02)', borderRadius: '16px', border: '1px dashed rgba(255,255,255,0.12)' }}>
            <p style={{ fontSize: '40px', margin: '0 0 12px' }}>📸</p>
            <h3 style={{ fontSize: '20px', color: 'white', marginBottom: '8px' }}>Pehle Supporter Bano!</h3>
            <p style={{ color: 'rgba(255,255,255,0.65)', maxWidth: '400px', margin: '0 auto 18px', fontSize: '14px', lineHeight: 1.6 }}>
              Support karne ke baad apna naam aur photo Wall of Love par lagwane ke liye WhatsApp par bhejein.
              Agar upload nahi ho sakta toh seedha <strong style={{ color: 'var(--gold)' }}>Photo WhatsApp par bhejo</strong>.
            </p>
            <a
              href={whatsappPhotoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-gold"
              style={{ fontSize: '14px', padding: '12px 22px' }}
            >
              📲 Photo WhatsApp par bhejo
            </a>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="section" style={{ background: 'var(--navy)' }} id="supporter-gallery">
      <div className="container">
        <span className="section-label">Wall of Love</span>
        <h2 className="section-title">Supporter Gallery</h2>
        <div className="section-divider" />

        <div style={{
          display: 'flex',
          gap: '16px',
          justifyContent: 'center',
          flexWrap: 'wrap',
          marginTop: '24px'
        }}>
          {supporters.map((s, i) => (
            <div key={i} style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '8px',
              animation: `fadeInUp 0.5s ease forwards`,
              animationDelay: `${i * 0.1}s`,
              opacity: 0,
              maxWidth: '140px'
            }}>
              <div style={{
                width: '80px',
                height: '80px',
                borderRadius: '50%',
                overflow: 'hidden',
                border: '3px solid var(--gold)',
                boxShadow: '0 0 20px rgba(255, 213, 79, 0.2)',
                transition: 'transform 0.3s, box-shadow 0.3s',
                cursor: 'pointer',
                marginBottom: '4px'
              }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'scale(1.1)';
                  e.currentTarget.style.boxShadow = '0 0 30px rgba(255, 213, 79, 0.4)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'scale(1)';
                  e.currentTarget.style.boxShadow = '0 0 20px rgba(255, 213, 79, 0.2)';
                }}
              >
                <img
                  src={s.selfie_url}
                  alt={s.name}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </div>

              {s.profession && (
                <span style={{
                  fontSize: '9px',
                  background: 'rgba(255,213,79,0.1)',
                  color: 'var(--gold)',
                  padding: '2px 8px',
                  borderRadius: '12px',
                  border: '1px solid rgba(255,213,79,0.3)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  maxWidth: '100%'
                }}>
                  {s.profession}
                </span>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
                <span style={{
                  fontSize: '13px',
                  color: 'white',
                  fontWeight: 600,
                  fontFamily: 'var(--font-display)',
                  textAlign: 'center',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  maxWidth: '100%'
                }}>
                  {s.name || 'Anonymous'}
                </span>
                <span style={{
                  fontSize: '11px',
                  color: 'var(--gold)',
                  fontWeight: 500
                }}>
                  ₹{s.amount.toLocaleString('en-IN')}
                </span>
              </div>

              {s.message && s.message !== 'Supporter' && (
                <p style={{
                  fontSize: '11px',
                  color: 'rgba(255,255,255,0.6)',
                  textAlign: 'center',
                  fontStyle: 'italic',
                  margin: '4px 0 0 0',
                  lineHeight: '1.4',
                  display: '-webkit-box',
                  WebkitLineClamp: 3,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden'
                }}>
                  &quot;{s.message}&quot;
                </p>
              )}
            </div>
          ))}
        </div>

        <div style={{
          marginTop: '24px',
          padding: '16px',
          background: 'rgba(255,213,79,0.05)',
          borderRadius: '12px',
          border: '1px dashed rgba(255,213,79,0.25)',
          textAlign: 'center',
        }}>
          <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.75)', marginBottom: '12px' }}>
            Apna naam aur photo Wall of Love par lagwana hai? Upload nahi ho sakta toh Photo WhatsApp par bhejo.
          </p>
          <a
            href={whatsappPhotoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-outline"
            style={{ fontSize: '13px', padding: '10px 18px' }}
          >
            📲 Photo WhatsApp par bhejo
          </a>
        </div>

        <style jsx>{`
          @keyframes fadeInUp {
            from {
              opacity: 0;
              transform: translateY(20px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }
        `}</style>
      </div>
    </section>
  );
}
