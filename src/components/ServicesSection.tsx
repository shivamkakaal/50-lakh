'use client';

import { getWhatsAppUrl } from '@/lib/constants';

const SERVICES = [
  {
    icon: '🎬',
    title: 'Video Editing',
    description:
      'Instagram Reels, YouTube Shorts, aur dukaan/brand ke liye clean promo video editing.',
    tag: 'Reels · Shorts · Promo',
    whatsappText: 'Hi Shivam, mujhe Video Editing service chahiye. Details share karo.',
  },
  {
    icon: '💻',
    title: 'Website Banana',
    description:
      'Aapki dukaan, business, ya portfolio ke liye fast aur mobile-friendly website.',
    tag: 'Business · Landing Page',
    whatsappText: 'Hi Shivam, mujhe apni Website banwani hai. Rate aur details batayein.',
  },
  {
    icon: '📢',
    title: 'Dukaan / Business Promotion',
    description:
      '₹49 mein Story promotion aur ₹199 mein aapke business ki poori Reel bana kar promotion.',
    tag: 'Story ₹49 · Reel ₹199',
    whatsappText: 'Hi Shivam, mujhe apne business ki Story/Reel promotion karwani hai.',
  },
];

export default function ServicesSection() {
  return (
    <section className="section" id="services" style={{ background: 'var(--navy)' }}>
      <div className="container">
        <span className="section-label">Work With Me</span>
        <h2 className="section-title">Kaam Karwa Ke Madad Karein</h2>
        <div className="section-divider" />

        <p style={{ fontSize: 15, color: 'rgba(255,255,255,0.75)', marginBottom: 24, lineHeight: 1.65 }}>
          Sirf donation hi nahi — aap mujhse apna kaam karwa kar bhi is mission mein saath de sakte hain.
          Isse main apni mehnat se paise kama kar loan chuka paunga.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {SERVICES.map((service) => (
            <div
              key={service.title}
              className="card"
              style={{
                padding: '18px 16px',
                border: '1px solid rgba(255,213,79,0.16)',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <h3 style={{ fontSize: 17, color: 'white', margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span>{service.icon}</span>
                  <span>{service.title}</span>
                </h3>
                <span
                  className="mono"
                  style={{
                    fontSize: 10,
                    color: 'var(--gold)',
                    background: 'rgba(255,213,79,0.1)',
                    border: '1px solid rgba(255,213,79,0.25)',
                    padding: '3px 8px',
                    borderRadius: '9999px',
                  }}
                >
                  {service.tag}
                </span>
              </div>

              <p style={{ fontSize: 13.5, color: 'rgba(255,255,255,0.68)', margin: 0, lineHeight: 1.55 }}>
                {service.description}
              </p>

              <div style={{ marginTop: 2 }}>
                <a
                  href={getWhatsAppUrl(service.whatsappText)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-outline"
                  style={{
                    padding: '9px 16px',
                    fontSize: 13,
                    width: '100%',
                    borderColor: 'rgba(72,187,120,0.5)',
                    color: '#68D391',
                  }}
                >
                  💬 WhatsApp par kaam ke liye baat karein →
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
