import React, { useState, useEffect } from 'react';
import { Award, Clock, Sparkles } from 'lucide-react';

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

export const BacCountdown: React.FC = () => {
  // Official BAC 2027 approximate target date: First Sunday of June (June 6, 2027)
  const targetDate = new Date('2027-06-06T08:30:00+01:00').getTime();

  const calculateTimeLeft = (): TimeLeft => {
    const now = new Date().getTime();
    const difference = targetDate - now;

    if (difference <= 0) {
      return { days: 0, hours: 0, minutes: 0, seconds: 0 };
    }

    return {
      days: Math.floor(difference / (1000 * 60 * 60 * 24)),
      hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
      minutes: Math.floor((difference / 1000 / 60) % 60),
      seconds: Math.floor((difference / 1000) % 60),
    };
  };

  const [timeLeft, setTimeLeft] = useState<TimeLeft>(calculateTimeLeft);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  return (
    <div
      className="bac-countdown-wrapper is-floating"
      style={{
        margin: '1.75rem auto 1rem',
        maxWidth: '680px',
        padding: '1.25rem 1.5rem',
        borderRadius: 'var(--radius-xl)',
        background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.15), rgba(124, 58, 237, 0.18))',
        border: '1.5px solid rgba(245, 158, 11, 0.45)',
        boxShadow: '0 18px 45px rgba(0, 0, 0, 0.4), 0 0 35px rgba(245, 158, 11, 0.2)',
        backdropFilter: 'blur(16px)',
        textAlign: 'center',
        transformStyle: 'preserve-3d',
        perspective: '1000px',
        animation: 'bac3dFloatingMotion 8s ease-in-out infinite',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.5rem',
          marginBottom: '0.85rem',
        }}
      >
        <Sparkles size={18} color="var(--color-gold-400)" />
        <h3
          style={{
            margin: 0,
            fontSize: '1.15rem',
            fontWeight: 800,
            color: 'var(--color-gold-400)',
            letterSpacing: '0.2px',
          }}
        >
          العد التنازلي لاجتياز شهادة البكالوريا (دورة 2027)
        </h3>
        <Award size={18} color="var(--color-gold-400)" />
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: '0.75rem',
          maxWidth: '520px',
          margin: '0 auto',
        }}
      >
        {/* Days */}
        <div
          style={{
            padding: '0.75rem 0.5rem',
            borderRadius: 'var(--radius-lg)',
            background: 'rgba(0, 0, 0, 0.4)',
            border: '1px solid rgba(245, 158, 11, 0.25)',
          }}
        >
          <span
            style={{
              display: 'block',
              fontSize: '1.85rem',
              fontWeight: 900,
              color: 'var(--color-gold-400)',
              fontFamily: 'monospace',
              lineHeight: 1.1,
            }}
          >
            {timeLeft.days}
          </span>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 700 }}>
            يوم
          </span>
        </div>

        {/* Hours */}
        <div
          style={{
            padding: '0.75rem 0.5rem',
            borderRadius: 'var(--radius-lg)',
            background: 'rgba(0, 0, 0, 0.4)',
            border: '1px solid rgba(245, 158, 11, 0.25)',
          }}
        >
          <span
            style={{
              display: 'block',
              fontSize: '1.85rem',
              fontWeight: 900,
              color: '#fff',
              fontFamily: 'monospace',
              lineHeight: 1.1,
            }}
          >
            {String(timeLeft.hours).padStart(2, '0')}
          </span>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 700 }}>
            ساعة
          </span>
        </div>

        {/* Minutes */}
        <div
          style={{
            padding: '0.75rem 0.5rem',
            borderRadius: 'var(--radius-lg)',
            background: 'rgba(0, 0, 0, 0.4)',
            border: '1px solid rgba(245, 158, 11, 0.25)',
          }}
        >
          <span
            style={{
              display: 'block',
              fontSize: '1.85rem',
              fontWeight: 900,
              color: '#fff',
              fontFamily: 'monospace',
              lineHeight: 1.1,
            }}
          >
            {String(timeLeft.minutes).padStart(2, '0')}
          </span>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 700 }}>
            دقيقة
          </span>
        </div>

        {/* Seconds */}
        <div
          style={{
            padding: '0.75rem 0.5rem',
            borderRadius: 'var(--radius-lg)',
            background: 'rgba(0, 0, 0, 0.4)',
            border: '1px solid rgba(245, 158, 11, 0.25)',
          }}
        >
          <span
            style={{
              display: 'block',
              fontSize: '1.85rem',
              fontWeight: 900,
              color: 'var(--color-primary-300)',
              fontFamily: 'monospace',
              lineHeight: 1.1,
            }}
          >
            {String(timeLeft.seconds).padStart(2, '0')}
          </span>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 700 }}>
            ثانية
          </span>
        </div>
      </div>

      <div
        style={{
          marginTop: '0.75rem',
          fontSize: '0.825rem',
          color: 'var(--text-secondary)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.35rem',
        }}
      >
        <Clock size={13} color="var(--color-gold-400)" />
        <span>كل دقيقة من المراجعة والاجتهاد تقرّبك خطوة نحو التميّز والامتياز</span>
      </div>
    </div>
  );
};
