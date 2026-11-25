import { CheckCircle2, Mail, Send } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { submitContactInquiry } from '../services/portfolioApi';
import type { ContactMessage, InquiryType } from '../types/portfolio';

interface ContactSectionProps {
  onInquirySubmitted?: (message: ContactMessage) => void;
}

const INQUIRY_TYPES: InquiryType[] = [
  'Full-Time Role',
  'Freelance / Consulting',
  'Technical Collaboration',
  'General Inquiry',
];

export function ContactSection({ onInquirySubmitted }: ContactSectionProps) {
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [inquiryType, setInquiryType] = useState<InquiryType>('Full-Time Role');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedInfo, setSubmittedInfo] = useState<{
    id: string;
    senderName: string;
    mode: string;
  } | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg(null);

    if (senderName.trim().length < 2) {
      setErrorMsg('Please enter your name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(senderEmail.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (message.trim().length < 10) {
      setErrorMsg('Please provide a short message (at least 10 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitContactInquiry({
        senderName,
        senderEmail,
        inquiryType,
        message,
      });

      onInquirySubmitted?.({
        id: result.id,
        senderName: senderName.trim(),
        senderEmail: senderEmail.trim().toLowerCase(),
        inquiryType,
        message: message.trim(),
        status: 'New',
        createdAt: new Date().toISOString(),
      });

      setSubmittedInfo({
        id: result.id,
        senderName: senderName.trim(),
        mode: result.mode,
      });
      setSenderName('');
      setSenderEmail('');
      setInquiryType('Full-Time Role');
      setMessage('');
    } catch (error) {
      setErrorMsg(
        error instanceof Error
          ? error.message
          : 'Unable to send your inquiry right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section id="contact" className="py-16 sm:py-20 border-t border-slate-800/80">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left Column: Direct Details */}
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-2">
              <p className="text-sm font-medium text-emerald-400">04. Contact</p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white [text-wrap:balance]">
                Let&apos;s discuss a role or engineering project.
              </h2>
              <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
                Whether you are hiring a Full-Stack Developer, looking for an IT &amp; MIS
                specialist, or scoping an internal ERP or reporting tool, send a message and I will
                respond promptly.
              </p>
            </div>

            <div className="pt-4 border-t border-slate-800 space-y-4 text-sm">
              <div>
                <p className="text-xs font-mono text-slate-500">Direct Email</p>
                <a
                  href="mailto:vaibhavchourasiya1999@gmail.com"
                  className="inline-flex items-center gap-2 text-slate-200 hover:text-emerald-300 font-medium mt-1 transition-colors"
                >
                  <Mail className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span>vaibhavchourasiya1999@gmail.com</span>
                </a>
              </div>

              <div>
                <p className="text-xs font-mono text-slate-500">Engagement Scope</p>
                <p className="text-slate-300 mt-1">
                  Full-Time Engineering · ERP &amp; Internal Tools · Automated MIS &amp; Power BI
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Contact Form Card */}
          <div className="lg:col-span-7 bg-[#111827] border border-slate-800 rounded-xl p-6 sm:p-8">
            {submittedInfo ? (
              <div className="py-8 space-y-5">
                <div className="inline-flex items-center gap-2 text-emerald-400 font-semibold text-base">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>Inquiry received</span>
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Thank you, <span className="text-white font-medium">{submittedInfo.senderName}</span>.
                  Your message has been logged to Vaibhav&apos;s inbox and marked for follow-up.
                </p>
                <p className="text-xs font-mono text-slate-500">
                  Reference ID: {submittedInfo.id}
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setSubmittedInfo(null)}
                    className="px-4 py-2 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors cursor-pointer"
                  >
                    Send Another Inquiry
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor="contact-name" className="block text-xs font-medium text-slate-300">
                      Your Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      maxLength={100}
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      placeholder="Recruiter or Client Name"
                      className="w-full px-3.5 py-2.5 text-sm text-white bg-[#0B0F19] border border-slate-700 focus:border-emerald-400 rounded-lg outline-none transition-colors placeholder:text-slate-500"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="contact-email" className="block text-xs font-medium text-slate-300">
                      Work Email
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      maxLength={160}
                      value={senderEmail}
                      onChange={(e) => setSenderEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="w-full px-3.5 py-2.5 text-sm text-white bg-[#0B0F19] border border-slate-700 focus:border-emerald-400 rounded-lg outline-none transition-colors placeholder:text-slate-500"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="contact-type" className="block text-xs font-medium text-slate-300">
                    Inquiry Type
                  </label>
                  <select
                    id="contact-type"
                    value={inquiryType}
                    onChange={(e) => setInquiryType(e.target.value as InquiryType)}
                    className="w-full px-3.5 py-2.5 text-sm text-white bg-[#0B0F19] border border-slate-700 focus:border-emerald-400 rounded-lg outline-none transition-colors"
                  >
                    {INQUIRY_TYPES.map((type) => (
                      <option key={type} value={type} className="bg-[#0B0F19] text-white">
                        {type}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="contact-message" className="block text-xs font-medium text-slate-300">
                      Project or Role Details
                    </label>
                    <span className="text-xs font-mono text-slate-500 tabular-nums">
                      {message.length} / 2000
                    </span>
                  </div>
                  <textarea
                    id="contact-message"
                    required
                    rows={5}
                    maxLength={2000}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share role details, timelines, or the technical workflow you want to build..."
                    className="w-full px-3.5 py-2.5 text-sm text-white bg-[#0B0F19] border border-slate-700 focus:border-emerald-400 rounded-lg outline-none transition-colors resize-y placeholder:text-slate-500"
                  />
                </div>

                {errorMsg && (
                  <p role="alert" className="text-xs text-rose-400 font-medium">
                    {errorMsg}
                  </p>
                )}

                <div className="flex items-center justify-between gap-4 pt-1">
                  <p className="text-xs text-slate-500">
                    Messages are delivered directly to Vaibhav&apos;s private inbox.
                  </p>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
                  >
                    <Send className="w-4 h-4 shrink-0" />
                    <span>{submitting ? 'Sending...' : 'Send Inquiry'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
