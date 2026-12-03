import React, { useState } from 'react';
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
  const [hasCopiedEmail, setHasCopiedEmail] = useState(false);
  const [hasCopiedInquiry, setHasCopiedInquiry] = useState(false);

  const handleCopyEmail = async () => {
    const copied = await copyTextToClipboard(STUDIO_INFO.email);
    if (copied) {
      soundscape.playHoverSound();
      setHasCopiedEmail(true);
      window.setTimeout(() => setHasCopiedEmail(false), 2200);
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
    return `mailto:${STUDIO_INFO.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const handleCopyInquiry = async () => {
    const summary = [
      `To: ${STUDIO_INFO.email}`,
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
    <section className="min-h-screen pt-28 sm:pt-36 pb-24 px-6 sm:px-10 max-w-6xl mx-auto w-full">
      {/* Heading & Booking Status */}
      <div
        className="pb-8 border-b flex flex-col sm:flex-row sm:items-end justify-between gap-4"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div>
          <span className="font-mono text-xs opacity-50 uppercase tracking-widest block mb-2">
            COMMISSION &middot; INQUIRIES
          </span>
          <h1
            className="text-4xl sm:text-6xl md:text-7xl font-normal tracking-tight"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Contact
          </h1>
        </div>

        {/* Booking Status Line */}
        <div className="flex items-center gap-2.5 font-mono text-[11px] tracking-widest uppercase opacity-80 sm:pb-2">
          <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
          </span>
          <span>{STUDIO_INFO.bookingStatus}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-12 lg:gap-16 pt-12">
        {/* Left Column: Direct Email & Socials Only */}
        <div className="md:col-span-5 space-y-10 font-mono text-xs">
          {/* Email with One-Click Copy */}
          <div>
            <span className="text-[10px] opacity-40 uppercase tracking-widest mb-2.5 flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5" /> EMAIL
            </span>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleCopyEmail}
                className="group inline-flex items-center gap-2.5 text-left text-base font-normal bg-transparent border-none p-0 text-current cursor-pointer"
                title="Click to copy email address"
                aria-label="Copy studio email address"
              >
                <span className="group-hover:underline underline-offset-4">
                  {STUDIO_INFO.email}
                </span>
                <span className="inline-flex items-center gap-1.5 text-[10px] tracking-widest uppercase opacity-55 group-hover:opacity-100 transition-opacity">
                  <AnimatePresence mode="wait" initial={false}>
                    {hasCopiedEmail ? (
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
            <div className="mt-2 flex items-center gap-3 text-[10px] tracking-widest uppercase">
              <span className="opacity-40">
                {hasCopiedEmail ? 'Copied to clipboard' : 'Click address to copy'}
              </span>
              <span className="opacity-20">&middot;</span>
              <a
                href={`mailto:${STUDIO_INFO.email}`}
                className="opacity-55 hover:opacity-100 underline underline-offset-4 transition-opacity"
              >
                Open Mail App
              </a>
            </div>
          </div>

          {/* Elsewhere / Socials */}
          <div>
            <span className="block text-[10px] opacity-40 uppercase tracking-widest mb-3">
              ELSEWHERE
            </span>
            <div className="space-y-3">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between py-2.5 border-b group transition-opacity opacity-80 hover:opacity-100"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <div>
                  <span className="block text-sm font-normal tracking-wide">Instagram</span>
                  <span className="text-[11px] opacity-50">@untitled.films</span>
                </div>
                <ArrowUpRight className="w-4 h-4 opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
              </a>

              <a
                href="https://youtube.com"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between py-2.5 border-b group transition-opacity opacity-80 hover:opacity-100"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <div>
                  <span className="block text-sm font-normal tracking-wide">YouTube</span>
                  <span className="text-[11px] opacity-50">Untitled. Films</span>
                </div>
                <ArrowUpRight className="w-4 h-4 opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
              </a>
            </div>
          </div>
        </div>

        {/* Right Column: Interactive Form */}
        <div className="md:col-span-7">
          {status === 'sent' ? (
            <div
              className="p-8 sm:p-10 rounded border space-y-5 animate-fadeIn"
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

              {/* Name */}
              <div>
                <label
                  htmlFor="cf-name"
                  className="block font-mono text-[10px] tracking-widest uppercase opacity-60 mb-2"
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
                  className="w-full px-4 py-3 rounded text-sm font-light bg-black/5 dark:bg-white/5 border border-[var(--border-subtle)] focus:border-current focus:outline-none transition-colors disabled:opacity-50"
                />
              </div>

              {/* Email */}
              <div>
                <label
                  htmlFor="cf-email"
                  className="block font-mono text-[10px] tracking-widest uppercase opacity-60 mb-2"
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
                  className="w-full px-4 py-3 rounded text-sm font-light bg-black/5 dark:bg-white/5 border border-[var(--border-subtle)] focus:border-current focus:outline-none transition-colors disabled:opacity-50"
                />
              </div>

              {/* Project Type */}
              <div>
                <label className="block font-mono text-[10px] tracking-widest uppercase opacity-60 mb-2">
                  PROJECT NATURE
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {['Film', 'Music Video', 'Commercial', 'Sound / Post'].map((type) => (
                    <button
                      type="button"
                      key={type}
                      disabled={isSubmitting}
                      onClick={() => setFormState({ ...formState, projectType: type })}
                      className={`font-mono text-xs py-2.5 px-2 rounded border transition-all cursor-pointer text-center disabled:opacity-50 ${
                        formState.projectType === type
                          ? 'bg-[var(--fg-primary)] text-[var(--bg-primary)] font-medium border-[var(--fg-primary)]'
                          : 'border border-[var(--border-subtle)] opacity-60 hover:opacity-100'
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
                  className="block font-mono text-[10px] tracking-widest uppercase opacity-60 mb-2"
                >
                  PROJECT OVERVIEW &amp; TIMELINE
                </label>
                <textarea
                  id="cf-message"
                  name="message"
                  required
                  rows={4}
                  disabled={isSubmitting}
                  value={formState.message}
                  onChange={(e) => setFormState({ ...formState, message: e.target.value })}
                  placeholder="Tell us about the narrative concept, scale, intended format, or delivery window..."
                  className="w-full px-4 py-3 rounded text-sm font-light bg-black/5 dark:bg-white/5 border border-[var(--border-subtle)] focus:border-current focus:outline-none transition-colors resize-y min-h-[120px] disabled:opacity-50"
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

              {/* Submit */}
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full sm:w-auto px-8 py-3.5 bg-[var(--fg-primary)] text-[var(--bg-primary)] font-mono text-xs tracking-widest uppercase font-medium rounded hover:opacity-90 active:scale-98 transition-all cursor-pointer shadow-md disabled:opacity-60 disabled:cursor-wait inline-flex items-center justify-center gap-2.5"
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
                <span className="font-mono text-[10px] tracking-widest uppercase opacity-40">
                  DIRECT TO {STUDIO_INFO.email}
                </span>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};
