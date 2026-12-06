import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { soundscape } from '../utils/audio';

interface AboutSectionProps {
  onNavigateToWork?: () => void;
  onNavigateToContact?: () => void;
}

interface TimeDisplayInfo {
  hours: string;
  minutes: string;
  tzCode: string;
  label: string;
}

interface VisitorLocation {
  timeZone: string;
  city?: string;
}

function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en-GB', { timeZone: tz }).format(new Date());
    return true;
  } catch {
    return false;
  }
}

function detectBrowserTimeZone(): string {
  try {
    const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (detected && typeof detected === 'string' && isValidTimeZone(detected)) {
      return detected;
    }
  } catch {
    // Fall through to UTC fallback
  }
  return 'UTC';
}

async function fetchIpVisitorLocation(signal: AbortSignal): Promise<VisitorLocation | null> {
  const providers: Array<{
    url: string;
    parse: (data: Record<string, unknown>) => VisitorLocation | null;
  }> = [
    {
      url: 'https://get.geojs.io/v1/ip/geo.json',
      parse: (data) => {
        const tz = typeof data.timezone === 'string' ? data.timezone : '';
        if (!tz || !isValidTimeZone(tz)) return null;
        const city = typeof data.city === 'string' && data.city.trim() ? data.city.trim() : undefined;
        return { timeZone: tz, city };
      },
    },
    {
      url: 'https://ipwho.is/?fields=success,city,timezone',
      parse: (data) => {
        if (data.success === false) return null;
        const tzObj = data.timezone as { id?: unknown } | undefined;
        const tz = typeof tzObj?.id === 'string' ? tzObj.id : '';
        if (!tz || !isValidTimeZone(tz)) return null;
        const city = typeof data.city === 'string' && data.city.trim() ? data.city.trim() : undefined;
        return { timeZone: tz, city };
      },
    },
    {
      url: 'https://ipapi.co/json/',
      parse: (data) => {
        if (data.error) return null;
        const tz = typeof data.timezone === 'string' ? data.timezone : '';
        if (!tz || !isValidTimeZone(tz)) return null;
        const city = typeof data.city === 'string' && data.city.trim() ? data.city.trim() : undefined;
        return { timeZone: tz, city };
      },
    },
  ];

  for (const provider of providers) {
    if (signal.aborted) return null;
    try {
      const res = await fetch(provider.url, {
        signal,
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) continue;
      const data = (await res.json()) as Record<string, unknown>;
      const parsed = provider.parse(data);
      if (parsed) return parsed;
    } catch {
      // Try next fallback provider
    }
  }

  return null;
}

function getShortTzCode(date: Date, timeZone: string): string {
  if (timeZone === 'Asia/Kolkata' || timeZone === 'Asia/Calcutta') {
    return 'IST';
  }

  // Pick a locale that yields clean regional abbreviations (e.g. GMT/BST for UK, EST/PST for US)
  const preferredLocale = timeZone.startsWith('Europe/')
    ? 'en-GB'
    : timeZone.startsWith('America/')
      ? 'en-US'
      : typeof navigator !== 'undefined' && navigator.language
        ? navigator.language
        : 'en-US';

  try {
    const tzParts = new Intl.DateTimeFormat(preferredLocale, {
      timeZone,
      timeZoneName: 'short',
    }).formatToParts(date);
    const code = tzParts.find((p) => p.type === 'timeZoneName')?.value;
    if (code) return code;
  } catch {
    // Fall through
  }

  return 'UTC';
}

function getTimeDisplayInfo(
  date: Date,
  timeZone: string,
  overrideCity?: string,
  isVisitorLocal = false
): TimeDisplayInfo {
  const resolvedTz = isValidTimeZone(timeZone) ? timeZone : 'UTC';

  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: resolvedTz,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);

  const hours = (parts.find((p) => p.type === 'hour')?.value || '00').padStart(2, '0');
  const minutes = (parts.find((p) => p.type === 'minute')?.value || '00').padStart(2, '0');
  const tzCode = getShortTzCode(date, resolvedTz);

  let city = overrideCity;
  if (!city) {
    if (isVisitorLocal && (resolvedTz === 'Asia/Kolkata' || resolvedTz === 'Asia/Calcutta')) {
      city = 'Your Time';
    } else {
      city = resolvedTz.split('/').pop()?.replace(/_/g, ' ') || resolvedTz;
    }
  } else if (
    isVisitorLocal &&
    city.toLowerCase() === 'bengaluru' &&
    (resolvedTz === 'Asia/Kolkata' || resolvedTz === 'Asia/Calcutta')
  ) {
    city = 'Your Time';
  }

  return {
    hours,
    minutes,
    tzCode,
    label: `${tzCode} · ${city}`,
  };
}

interface SlotDigitProps {
  digit: string;
  reelIndex: number;
  spinKey: number;
}

const SlotDigit: React.FC<SlotDigitProps> = ({ digit, reelIndex, spinKey }) => {
  const prevDigitRef = useRef<string>(digit);
  const lastSpinKeyRef = useRef<number>(spinKey);

  const { strip, shouldAnimate } = useMemo(() => {
    const startDigit = prevDigitRef.current;
    const isHoverSpin = spinKey !== lastSpinKeyRef.current;
    const digitChanged = digit !== startDigit;

    if (!isHoverSpin && !digitChanged) {
      return { strip: [digit], shouldAnimate: false };
    }

    const targetNum = parseInt(digit, 10) || 0;
    // Sequential staggered spin lengths across reels (left-to-right lock-in like a slot machine)
    const steps = isHoverSpin ? 7 + reelIndex * 2 : 3;
    const items: string[] = [digit];

    for (let i = 1; i < steps; i++) {
      const rollingNum = (targetNum - i + 100) % 10;
      items.push(String(rollingNum));
    }

    items.push(startDigit);
    return { strip: items, shouldAnimate: true };
  }, [digit, spinKey, reelIndex]);

  useEffect(() => {
    prevDigitRef.current = digit;
    lastSpinKeyRef.current = spinKey;
  }, [digit, spinKey]);

  const N = strip.length;
  const startOffsetPercent = `-${((N - 1) / N) * 100}%`;
  const duration = strip.length > 5 ? 0.44 + reelIndex * 0.13 : 0.35;

  return (
    <span
      className="relative inline-block h-[1.25em] w-[0.62em] overflow-hidden align-middle [mask-image:linear-gradient(to_bottom,transparent_0%,black_14%,black_86%,transparent_100%)]"
    >
      <motion.span
        key={`${spinKey}-${digit}`}
        initial={shouldAnimate ? { y: startOffsetPercent } : { y: '0%' }}
        animate={{ y: '0%' }}
        transition={
          shouldAnimate
            ? {
                duration,
                ease: [0.12, 0.94, 0.22, 1],
              }
            : { duration: 0 }
        }
        className="flex flex-col items-center will-change-transform"
      >
        {strip.map((val, idx) => (
          <span
            key={idx}
            className="h-[1.25em] leading-[1.25em] flex items-center justify-center shrink-0"
          >
            {val}
          </span>
        ))}
      </motion.span>
    </span>
  );
};

export const AboutSection: React.FC<AboutSectionProps> = ({
  onNavigateToContact,
}) => {
  const [now, setNow] = useState<Date>(() => new Date());
  const [visitorLocation, setVisitorLocation] = useState<VisitorLocation>(() => ({
    timeZone: detectBrowserTimeZone(),
  }));
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [spinKey, setSpinKey] = useState<number>(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Detect real network/IP timezone so visitors (including VPN users) see their active region's time
  useEffect(() => {
    const controller = new AbortController();

    fetchIpVisitorLocation(controller.signal).then((detected) => {
      if (!detected || controller.signal.aborted) return;
      setVisitorLocation((prev) => {
        if (prev.timeZone !== detected.timeZone) {
          setSpinKey((k) => k + 1);
        }
        return detected;
      });
    });

    return () => controller.abort();
  }, []);

  const handleToggleHover = (nextHovered: boolean) => {
    if (nextHovered === isHovered) return;
    soundscape.playHoverSound();
    setIsHovered(nextHovered);
    setSpinKey((prev) => prev + 1);
  };

  const localInfo = getTimeDisplayInfo(
    now,
    visitorLocation.timeZone,
    visitorLocation.city,
    true
  );
  const studioInfo = getTimeDisplayInfo(now, 'Asia/Kolkata', 'Bengaluru');
  const activeInfo = isHovered ? studioInfo : localInfo;

  return (
    <section className="min-h-screen pt-20 sm:pt-28 pb-12 sm:pb-16 px-5 sm:px-8 lg:px-10 w-full relative flex flex-col justify-between">
      <div>
        {/* Header */}
        <div
          className="w-full flex items-center justify-between pb-5 sm:pb-6 border-b transition-colors duration-300 gap-4"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="w-full sm:w-auto flex items-center justify-between sm:justify-start gap-3.5 sm:gap-5">
            <h1
              className="text-3xl sm:text-4xl md:text-5xl font-normal tracking-[-0.02em] text-[var(--fg-primary)]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              About
            </h1>

            {/* Animated Studio Emblem Video */}
            <div
              className="relative h-8 sm:h-11 md:h-12 aspect-[720/236] overflow-hidden rounded border border-[var(--border-subtle)] bg-black shadow-xs flex items-center justify-center shrink-0 transition-transform duration-300 hover:scale-105"
              title="Untitled. Emblem"
            >
              <video
                src="/assets/aistudio/ezgif-57417afa65a69434_e9f62e4e.mp4"
                autoPlay
                loop
                muted
                playsInline
                className="w-full h-full object-cover object-center pointer-events-none"
              />
            </div>
          </div>
        </div>

        {/* Main 2-Column Layout with minimal text and generous breathing room */}
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-16 pt-8 sm:pt-16 items-start">
          {/* Left Column: Minimal poetic bio */}
          <div className="lg:col-span-7 flex flex-col justify-between">
            <div className="space-y-4 sm:space-y-6">
              <p
                className="text-[19px] sm:text-2xl md:text-[25px] font-normal leading-[1.42] sm:leading-[1.45] text-[var(--fg-primary)] tracking-[-0.01em]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                With close to 6 years of experience of visual story telling and creative vision.
              </p>

              <p className="text-[15px] sm:text-lg font-light leading-[1.65] sm:leading-[1.7] text-[var(--fg-dim)]">
                Led Short Films and Founder-led YouTube channel. Expertising in CGI, Visual Effects and Editing.
              </p>
            </div>
          </div>

          {/* Right Column: Minimal Overview Card (Only 3 essential rows) */}
          <div className="lg:col-span-5 w-full">
            <div
              className="rounded border p-5 sm:p-7 shadow-xs transition-all duration-300"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              {/* Card Label */}
              <div
                className="font-mono text-[10px] tracking-[0.14em] uppercase opacity-45 pb-3 border-b text-[var(--fg-primary)]"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                OVERVIEW
              </div>

              {/* Clean, sparse rows */}
              <div className="divide-y font-mono text-xs" style={{ borderColor: 'var(--border-subtle)' }}>
                {/* BASED */}
                <div className="py-3.5 sm:py-4 flex items-baseline justify-between gap-4">
                  <span className="text-[10px] tracking-[0.1em] uppercase opacity-40 text-[var(--fg-dim)] shrink-0">
                    BASED
                  </span>
                  <span className="text-right text-[12px] text-[var(--fg-primary)] font-normal">
                    Bengaluru, India
                  </span>
                </div>

                {/* DISCIPLINES */}
                <div className="py-3.5 sm:py-4 flex items-baseline justify-between gap-4">
                  <span className="text-[10px] tracking-[0.1em] uppercase opacity-40 text-[var(--fg-dim)] shrink-0">
                    DISCIPLINES
                  </span>
                  <span className="text-right text-[12px] text-[var(--fg-primary)] font-normal">
                    Visual Storytelling
                  </span>
                </div>

                {/* AVAILABILITY */}
                <div className="pt-3 sm:pt-4 flex items-center justify-between gap-4">
                  <span className="text-[10px] tracking-[0.1em] uppercase opacity-40 text-[var(--fg-dim)] shrink-0">
                    AVAILABILITY
                  </span>
                  <button
                    onClick={onNavigateToContact}
                    className="min-h-[40px] sm:min-h-0 text-right flex items-center justify-end gap-1.5 text-emerald-500 dark:text-emerald-400 font-medium text-[11px] hover:underline underline-offset-4 cursor-pointer bg-transparent border-none p-0"
                    title="Contact for commissions"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 shrink-0 animate-pulse" />
                    <span>Accepting Commissions</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Minimal Slot-Machine Time & Automatic Timezone Bar */}
      <div
        className="w-full mt-12 sm:mt-28 pt-6 sm:pt-8 border-t transition-colors duration-300"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div
          onMouseEnter={() => handleToggleHover(true)}
          onMouseLeave={() => handleToggleHover(false)}
          onClick={() => {
            if (window.matchMedia('(hover: none)').matches) {
              handleToggleHover(!isHovered);
            }
          }}
          className="w-full sm:w-auto flex sm:inline-flex items-baseline justify-between sm:justify-start gap-3 sm:gap-5 cursor-pointer select-none group py-1 min-h-[44px]"
          title="Hover to switch to studio time"
        >
          {/* Hours : Minutes Slot Reels */}
          <div className="font-mono text-2xl sm:text-3xl font-normal tracking-[-0.02em] text-[var(--fg-primary)] tabular-nums inline-flex items-center shrink-0">
            <SlotDigit digit={activeInfo.hours[0]} reelIndex={0} spinKey={spinKey} />
            <SlotDigit digit={activeInfo.hours[1]} reelIndex={1} spinKey={spinKey} />
            <span className="inline-flex items-center justify-center h-[1.25em] leading-[1.25em] mx-[1px] opacity-55 group-hover:opacity-95 transition-opacity">
              :
            </span>
            <SlotDigit digit={activeInfo.minutes[0]} reelIndex={2} spinKey={spinKey} />
            <SlotDigit digit={activeInfo.minutes[1]} reelIndex={3} spinKey={spinKey} />
          </div>

          {/* Minimal Timezone Reel Flip */}
          <div className="relative h-[1.3em] overflow-hidden inline-flex items-center min-w-0 [mask-image:linear-gradient(to_bottom,transparent_0%,black_15%,black_85%,transparent_100%)]">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={isHovered ? 'studio-tz' : `local-tz-${localInfo.label}`}
                initial={{ y: '-115%', opacity: 0 }}
                animate={{ y: '0%', opacity: 1 }}
                exit={{ y: '115%', opacity: 0 }}
                transition={{ duration: 0.45, ease: [0.14, 0.94, 0.24, 1] }}
                className="font-mono text-[11px] sm:text-xs tracking-[0.12em] sm:tracking-[0.14em] uppercase text-[var(--fg-dim)] group-hover:text-[var(--fg-primary)] transition-colors whitespace-nowrap truncate block"
              >
                {activeInfo.label}
              </motion.span>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
};
