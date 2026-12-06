import React, { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Copy, Check, Mail, ArrowUpRight, Loader2, AlertCircle } from 'lucide-react';
import { STUDIO_INFO } from '../data/portfolioData';
import { soundscape } from '../utils/audio';

type SubmitStatus = 'idle' | 'submitting' | 'sent' | 'needs-activation' | 'error';

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to legacy execCommand fallback (handles restricted iframes)
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export const ContactSection: React.FC = () => {
  const [formState, setFormState] = useState({
    name: '',
    email: '',
    projectType: 'Film',
    message: '',
  });
  const [honeypot, setHoneypot] = useState('');
  const [status, setStatus] = useState<SubmitStatus>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null);
  const [hasCopiedInquiry, setHasCopiedInquiry] = useState(false);
  const copyTimeoutRef = useRef<number | null>(null);

  const contactEmails = [STUDIO_INFO.email, STUDIO_INFO.secondaryEmail];

  const handleCopyEmail = async (address: string) => {
    const copied = await copyTextToClipboard(address);
    if (copied) {
      soundscape.playHoverSound();
      setCopiedEmail(address);
      if (copyTimeoutRef.current !== null) {
        window.clearTimeout(copyTimeoutRef.current);
      }
      copyTimeoutRef.current = window.setTimeout(() => {
        setCopiedEmail(null);
        copyTimeoutRef.current = null;
      }, 2200);
    }
  };

  const buildMailtoHref = () => {
    const subject = `[${STUDIO_INFO.name}] ${formState.projectType} Inquiry — ${formState.name.trim() || 'New Project'}`;
    const body = [
      `Name: ${formState.name.trim()}`,
      `Email: ${formState.email.trim()}`,
      `Project Nature: ${formState.projectType}`,
      '',
      formState.message.trim(),
    ].join('\n');
    return `mailto:${STUDIO_INFO.email}?cc=${encodeURIComponent(STUDIO_INFO.secondaryEmail)}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const handleCopyInquiry = async () => {
    const summary = [
      `To: ${STUDIO_INFO.email}, ${STUDIO_INFO.secondaryEmail}`,
      `Subject: [${STUDIO_INFO.name}] ${formState.projectType} Inquiry — ${formState.name.trim()}`,
      `From: ${formState.name.trim()} <${formState.email.trim()}>`,
      '',
      formState.message.trim(),
    ].join('\n');
    const copied = await copyTextToClipboard(summary);
    if (copied) {
      soundscape.playHoverSound();
      setHasCopiedInquiry(true);
      window.setTimeout(() => setHasCopiedInquiry(false), 2200);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.name.trim() || !formState.email.trim() || !formState.message.trim()) return;

    // Silent spam trap for bots
    if (honeypot.trim().length > 0) {
      setStatus('sent');
      return;
    }

    setStatus('submitting');
    setErrorMessage('');

    try {
      const response = await fetch(
        `https://formsubmit.co/ajax/${encodeURIComponent(STUDIO_INFO.email)}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            name: formState.name.trim(),
            email: formState.email.trim(),
            project_type: formState.projectType,
            message: formState.message.trim(),
            _subject: `[${STUDIO_INFO.name}] ${formState.projectType} Inquiry — ${formState.name.trim()}`,
            _cc: STUDIO_INFO.secondaryEmail,
            _replyto: formState.email.trim(),
            _template: 'table',
            _captcha: 'false',
            _honey: honeypot,
          }),
        }
      );

      const data = await response.json().catch(() => null);
      const isSuccess =
        response.ok && (data?.success === 'true' || data?.success === true);

      if (isSuccess) {
        soundscape.playHoverSound();
        setStatus('sent');
        return;
      }

      const rawMessage = typeof data?.message === 'string' ? data.message : '';
      if (rawMessage.toLowerCase().includes('activat')) {
        setStatus('needs-activation');
        setErrorMessage(
          `A one-time activation link has been dispatched to ${STUDIO_INFO.email}. Confirm it once in your inbox to unlock automatic form delivery—or send this inquiry directly via your mail app below.`
        );
        return;
      }

      setStatus('error');
      setErrorMessage(
        rawMessage || 'Unable to deliver directly right now. You can send it instantly via your email app below.'
      );
    } catch {
      setStatus('error');
      setErrorMessage(
        'Direct delivery could not be reached from this connection. Send your message via your email app below—your details are pre-filled.'
      );
    }
  };

  const handleReset = () => {
    setFormState({
      name: '',
      email: '',
      projectType: 'Film',
      message: '',
    });
    setHoneypot('');
    setStatus('idle');
    setErrorMessage('');
  };

  const isSubmitting = status === 'submitting';

  return (
    <section className="min-h-screen pt-20 sm:pt-28 pb-12 sm:pb-16 px-5 sm:px-8 lg:px-10 w-full flex flex-col justify-between">
      <div className="w-full">
        {/* Heading & Booking Status — aligned edge-to-edge with Navigation, Work & About */}
        <div
          className="w-full pb-5 sm:pb-6 border-b flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 transition-colors duration-300"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div>
            <span className="font-mono text-[10px] opacity-45 uppercase tracking-[0.14em] block mb-1.5 sm:mb-2">
              COMMISSION &middot; INQUIRIES
            </span>
            <h1
              className="text-3xl sm:text-4xl md:text-5xl font-normal tracking-[-0.02em] text-[var(--fg-primary)]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Contact
            </h1>
          </div>

          {/* Booking Status Line */}
          <div className="flex items-center gap-2.5 font-mono text-[10px] sm:text-[11px] tracking-[0.1em] sm:tracking-[0.12em] uppercase opacity-80 sm:pb-1">
            <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
            </span>
            <span>{STUDIO_INFO.bookingStatus}</span>
          </div>
        </div>

        {/* Fullscreen-Balanced 2-Column Editorial Grid */}
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-9 lg:gap-16 xl:gap-24 pt-8 sm:pt-14 items-start">
          {/* Left Column: Editorial Invite & Direct Email */}
          <div className="lg:col-span-5 flex flex-col gap-7 sm:gap-10">
            <p
              className="text-[19px] sm:text-2xl font-normal leading-[1.42] sm:leading-[1.45] text-[var(--fg-primary)] tracking-[-0.01em] max-w-md"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              For film commissions, visual direction, or collaborations, reach out directly or send a brief.
            </p>

            {/* Emails with One-Click Copy */}
            <div
              className="pt-6 sm:pt-8 border-t font-mono text-xs"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <span className="text-[10px] opacity-40 uppercase tracking-[0.14em] mb-4 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5" /> DIRECT EMAIL
              </span>
              <div className="space-y-4 sm:space-y-5">
                {contactEmails.map((address) => {
                  const isCopied = copiedEmail === address;
                  return (
                    <div key={address}>
                      <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                        <button
                          type="button"
                          onClick={() => handleCopyEmail(address)}
                          className="group min-h-[36px] sm:min-h-0 inline-flex items-center gap-2.5 text-left text-[15px] sm:text-lg font-normal bg-transparent border-none p-0 text-current cursor-pointer"
                          title={`Click to copy ${address}`}
                          aria-label={`Copy ${address}`}
                        >
                          <span className="group-hover:underline underline-offset-4 break-all">
                            {address}
                          </span>
                          <span className="inline-flex items-center gap-1.5 text-[10px] tracking-widest uppercase opacity-55 group-hover:opacity-100 transition-opacity shrink-0">
                            <AnimatePresence mode="wait" initial={false}>
                              {isCopied ? (
                                <motion.span
                                  key="copied"
                                  initial={{ opacity: 0, y: 4 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  exit={{ opacity: 0, y: -4 }}
                                  transition={{ duration: 0.18 }}
                                  className="inline-flex items-center gap-1 text-emerald-400"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  COPIED
                                </motion.span>
                              ) : (
                                <motion.span
                                  key="copy"
                                  initial={{ opacity: 0, y: 4 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  exit={{ opacity: 0, y: -4 }}
                                  transition={{ duration: 0.18 }}
                                  className="inline-flex items-center"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </motion.span>
                              )}
                            </AnimatePresence>
                          </span>
                        </button>
                      </div>
                      <div className="mt-1 sm:mt-2 flex items-center gap-3 text-[10px] tracking-[0.12em] uppercase">
                        <span className="opacity-40">
                          {isCopied ? 'Copied to clipboard' : 'Click address to copy'}
                        </span>
                        <span className="opacity-20">&middot;</span>
                        <a
                          href={`mailto:${address}`}
                          className="py-1 sm:py-0 inline-block opacity-60 sm:opacity-55 hover:opacity-100 underline underline-offset-4 transition-opacity"
                        >
                          Open Mail App
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Subtle Response Window Row */}
            <div
              className="pt-5 sm:pt-6 border-t flex items-baseline justify-between gap-4 font-mono text-xs w-full sm:max-w-md"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <span className="text-[10px] tracking-[0.12em] uppercase opacity-40 shrink-0">
                RESPONSE TIME
              </span>
              <span className="text-[12px] text-[var(--fg-dim)] text-right">
                Typically within 48 hours
              </span>
            </div>
          </div>

          {/* Right Column: Interactive Form */}
          <div className="lg:col-span-7 w-full">
            {status === 'sent' ? (
              <div
                className="p-8 sm:p-10 rounded border space-y-5"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <span className="font-mono text-xs text-emerald-400 uppercase tracking-widest flex items-center gap-2">
                  <Check className="w-3.5 h-3.5" />
                  INQUIRY DELIVERED
                </span>
                <h3 className="text-2xl sm:text-3xl font-normal tracking-tight">
                  Thank you, {formState.name}.
                </h3>
                <p className="opacity-75 font-mono text-xs leading-relaxed">
                  Your {formState.projectType} inquiry has been delivered directly to{' '}
                  <span className="opacity-100 underline underline-offset-4">{STUDIO_INFO.email}</span>.
                  Replies will be sent back to {formState.email} — typically within two business days.
                </p>
                <div className="pt-3 flex flex-wrap items-center gap-6">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="font-mono text-xs tracking-wider uppercase underline underline-offset-4 opacity-70 hover:opacity-100 cursor-pointer bg-transparent border-none p-0 text-current"
                  >
                    &larr; SEND ANOTHER MESSAGE
                  </button>
                  <a
                    href={buildMailtoHref()}
                    className="font-mono text-[11px] tracking-wider uppercase opacity-50 hover:opacity-100 transition-opacity inline-flex items-center gap-1"
                  >
                    SAVE COPY IN MAIL APP <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Hidden anti-spam honeypot */}
                <input
                  type="text"
                  name="_honey"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  className="sr-only"
                />

                {/* Name & Email Side-by-Side on Desktop */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                  <div>
                    <label
                      htmlFor="cf-name"
                      className="block font-mono text-[10px] tracking-[0.14em] uppercase opacity-55 mb-2"
                    >
                      YOUR NAME
                    </label>
                    <input
                      id="cf-name"
                      name="name"
                      type="text"
                      required
                      disabled={isSubmitting}
                      value={formState.name}
                      onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                      placeholder="e.g. Elena Moreau"
                      className="w-full min-h-[46px] px-4 py-3 rounded text-base sm:text-sm font-light bg-black/5 dark:bg-white/5 border border-[var(--border-subtle)] focus:border-current focus:outline-none transition-colors disabled:opacity-50"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="cf-email"
                      className="block font-mono text-[10px] tracking-[0.14em] uppercase opacity-55 mb-2"
                    >
                      EMAIL ADDRESS
                    </label>
                    <input
                      id="cf-email"
                      name="email"
                      type="email"
                      required
                      disabled={isSubmitting}
                      value={formState.email}
                      onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                      placeholder="elena@studio.com"
                      className="w-full min-h-[46px] px-4 py-3 rounded text-base sm:text-sm font-light bg-black/5 dark:bg-white/5 border border-[var(--border-subtle)] focus:border-current focus:outline-none transition-colors disabled:opacity-50"
                    />
                  </div>
                </div>

                {/* Project Type */}
                <div>
                  <label className="block font-mono text-[10px] tracking-[0.14em] uppercase opacity-55 mb-2">
                    PROJECT NATURE
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5">
                    {['Film', 'Music Video', 'Commercial', 'Sound / Post'].map((type) => (
                      <button
                        type="button"
                        key={type}
                        disabled={isSubmitting}
                        onClick={() => setFormState({ ...formState, projectType: type })}
                        className={`min-h-[44px] font-mono text-[11px] sm:text-xs py-2.5 px-2.5 sm:px-3 rounded border transition-all cursor-pointer text-center whitespace-nowrap disabled:opacity-50 ${
                          formState.projectType === type
                            ? 'bg-[var(--fg-primary)] text-[var(--bg-primary)] font-medium border-[var(--fg-primary)]'
                            : 'border border-[var(--border-subtle)] opacity-65 sm:opacity-60 hover:opacity-100'
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Message */}
                <div>
                  <label
                    htmlFor="cf-message"
                    className="block font-mono text-[10px] tracking-[0.14em] uppercase opacity-55 mb-2"
                  >
                    PROJECT OVERVIEW &amp; TIMELINE
                  </label>
                  <textarea
                    id="cf-message"
                    name="message"
                    required
                    rows={5}
                    disabled={isSubmitting}
                    value={formState.message}
                    onChange={(e) => setFormState({ ...formState, message: e.target.value })}
                    placeholder="Tell us about the narrative concept, scale, intended format, or delivery window..."
                    className="w-full px-4 py-3 rounded text-base sm:text-sm font-light bg-black/5 dark:bg-white/5 border border-[var(--border-subtle)] focus:border-current focus:outline-none transition-colors resize-y min-h-[132px] disabled:opacity-50"
                  />
                </div>

                {/* Delivery Fallback / Activation Notice */}
                {(status === 'error' || status === 'needs-activation') && (
                  <div
                    className="p-4 rounded border space-y-3 font-mono text-xs"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-subtle)',
                    }}
                    role="alert"
                  >
                    <div className="flex items-start gap-2.5">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                      <p className="opacity-85 leading-relaxed">{errorMessage}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 pl-6">
                      <a
                        href={buildMailtoHref()}
                        className="inline-flex items-center gap-1.5 underline underline-offset-4 opacity-95 hover:opacity-100 uppercase tracking-wider"
                      >
                        Send via Email App <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                      <button
                        type="button"
                        onClick={handleCopyInquiry}
                        className="inline-flex items-center gap-1.5 opacity-65 hover:opacity-100 uppercase tracking-wider cursor-pointer bg-transparent border-none p-0 text-current"
                      >
                        {hasCopiedInquiry ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            <span className="text-emerald-400">Inquiry Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            Copy Message
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {/* Submit Row — cleanly aligned to opposite edges on desktop */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5 sm:gap-4 pt-1">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full sm:w-auto min-h-[48px] px-8 py-3.5 bg-[var(--fg-primary)] text-[var(--bg-primary)] font-mono text-xs tracking-widest uppercase font-medium rounded hover:opacity-90 active:scale-98 transition-all cursor-pointer shadow-md disabled:opacity-60 disabled:cursor-wait inline-flex items-center justify-center gap-2.5"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        SENDING...
                      </>
                    ) : (
                      <>SEND INQUIRY &rarr;</>
                    )}
                  </button>
                  <span className="font-mono text-[10px] tracking-[0.12em] uppercase opacity-40 text-center sm:text-right">
                    DIRECT TO {STUDIO_INFO.email}
                  </span>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
