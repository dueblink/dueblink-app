'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { CalendarClock, CheckCircle2, AlertCircle, ArrowRight, Loader2, ArrowLeft } from 'lucide-react';

// ============================================================
// PAY OR REPLY: what the client sees and taps.
// One answer = one tap (plus a date or a short note).
// ============================================================

type Props = {
  code: string;
  state: 'open' | 'settled' | 'invalid';
  senderName?: string;
  clientFirstName?: string;
  amountText?: string;
  workDescription?: string;
  dueDateText?: string;
  daysLate?: number;
  paymentLink?: string;
  today?: string;
  previous?: { type: string; date: string | null } | null;
};

type Choice = 'promise' | 'paid' | 'issue' | null;

const GRADIENT = 'linear-gradient(to right, #245B92, #20B8BE)';

// "2026-12-05" -> "5 December 2026" (shown back to the client).
function longDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return y && m && d ? `${d} ${months[m - 1]} ${y}` : iso;
}

function addDays(iso: string, days: number): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-slate-50 text-[#0F172A] antialiased flex flex-col items-center px-4 py-8 sm:py-14">
      <div className="w-full max-w-md">{children}</div>
      <Link href="/" className="mt-8 text-[11px] font-semibold text-slate-400 hover:text-slate-600 transition">
        Sent with DueBlink
      </Link>
    </main>
  );
}

export default function ReplyClient(props: Props) {
  const { code, state, senderName, clientFirstName, amountText, workDescription, dueDateText, daysLate = 0, paymentLink, today = '', previous } = props;

  const [choice, setChoice] = useState<Choice>(null);
  const [date, setDate] = useState('');
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<{ type: Exclude<Choice, null>; date?: string } | null>(null);

  if (state === 'invalid') {
    return (
      <Shell>
        <div className="bg-white border border-slate-200 rounded-3xl p-7 text-center shadow-sm">
          <AlertCircle className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h1 className="text-lg font-black">This link isn&apos;t valid</h1>
          <p className="text-sm text-slate-500 mt-2">Please check the link in the message you received, or reply to the sender directly.</p>
        </div>
      </Shell>
    );
  }

  if (state === 'settled') {
    return (
      <Shell>
        <div className="bg-white border border-slate-200 rounded-3xl p-7 text-center shadow-sm">
          <CheckCircle2 className="w-10 h-10 text-[#20B8BE] mx-auto mb-3" />
          <h1 className="text-lg font-black">Nothing to pay here</h1>
          <p className="text-sm text-slate-500 mt-2">This payment is already settled. Thank you!</p>
        </div>
      </Shell>
    );
  }

  const from = senderName || 'your service provider';

  const send = async () => {
    if (!choice) return;
    setError('');
    if (choice === 'promise' && !date) { setError('Please pick a date.'); return; }
    if (choice === 'issue' && note.trim().length < 3) { setError('Please write a few words about the problem.'); return; }

    setSending(true);
    try {
      const response = await fetch('/api/client-reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, type: choice, date: choice === 'promise' ? date : undefined, note: note.trim() }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) {
        setError(data.error || 'Something went wrong. Please try again.');
        return;
      }
      setDone({ type: choice, date: choice === 'promise' ? date : undefined });
    } catch {
      setError('No connection. Please try again.');
    } finally {
      setSending(false);
    }
  };

  // ---------- After answering ----------
  if (done) {
    const message =
      done.type === 'promise'
        ? `Thanks! ${from} now knows you'll pay on ${longDate(done.date || '')}. You won't get more reminders before then.`
        : done.type === 'paid'
          ? `Thanks! ${from} will check and confirm. You won't get more reminders in the meantime.`
          : `Thanks for telling us. ${from} has your message and will get back to you.`;
    return (
      <Shell>
        <div className="bg-white border border-slate-200 rounded-3xl p-7 text-center shadow-sm">
          <CheckCircle2 className="w-11 h-11 text-[#20B8BE] mx-auto mb-3" />
          <h1 className="text-lg font-black">Answer sent</h1>
          <p className="text-sm text-slate-600 mt-2 leading-relaxed">{message}</p>
          {done.type === 'promise' && paymentLink && (
            <a href={paymentLink} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-[#245B92] hover:text-[#20B8BE] transition">
              Or pay now <ArrowRight size={14} />
            </a>
          )}
        </div>
      </Shell>
    );
  }

  const optionClass = 'w-full text-left px-4 py-3.5 rounded-2xl border font-bold text-sm transition cursor-pointer flex items-center gap-3';

  return (
    <Shell>
      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-7 shadow-sm">
        {/* The request */}
        <p className="text-xs font-semibold text-slate-500">
          {clientFirstName ? `Hi ${clientFirstName}, payment request from ` : 'Payment request from '}
          <span className="text-slate-800 font-bold">{from}</span>
        </p>
        <p className="text-4xl font-black tracking-tight mt-3">{amountText}</p>
        {workDescription && <p className="text-sm text-slate-600 font-medium mt-1">for {workDescription}</p>}
        {dueDateText && (
          <p className={`text-xs font-bold mt-2 ${daysLate > 0 ? 'text-amber-700' : 'text-slate-500'}`}>
            Due {dueDateText}
            {daysLate > 0 ? ` · ${daysLate} ${daysLate === 1 ? 'day' : 'days'} late` : daysLate === 0 ? ' · due today' : ''}
          </p>
        )}

        {previous?.type === 'promise' && previous.date && (
          <p className="mt-4 text-xs font-semibold text-slate-500 bg-slate-50 border border-slate-100 rounded-xl px-3 py-2">
            You said you&apos;d pay on {longDate(previous.date)}. You can change it below.
          </p>
        )}

        {/* Pay now */}
        {paymentLink && !choice && (
          <a
            href={paymentLink}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-2xl text-white font-bold text-sm shadow-md hover:opacity-95 transition"
            style={{ background: GRADIENT }}
          >
            Pay now <ArrowRight size={16} />
          </a>
        )}

        {/* The three answers */}
        {!choice && (
          <div className={`space-y-2.5 ${paymentLink ? 'mt-3' : 'mt-6'}`}>
            <button type="button" onClick={() => { setChoice('promise'); setDate(addDays(today, 3)); }} className={`${optionClass} border-slate-200 hover:bg-slate-50`}>
              <CalendarClock size={18} className="text-[#245B92] shrink-0" /> I&apos;ll pay on a date
            </button>
            <button type="button" onClick={() => setChoice('paid')} className={`${optionClass} border-slate-200 hover:bg-slate-50`}>
              <CheckCircle2 size={18} className="text-[#20B8BE] shrink-0" /> I&apos;ve already paid
            </button>
            <button type="button" onClick={() => setChoice('issue')} className={`${optionClass} border-slate-200 hover:bg-slate-50`}>
              <AlertCircle size={18} className="text-amber-600 shrink-0" /> There&apos;s a problem with this payment
            </button>
          </div>
        )}

        {/* The chosen answer */}
        {choice && (
          <div className="mt-6 space-y-3">
            {choice === 'promise' && (
              <label className="block">
                <span className="text-xs font-bold text-slate-500 uppercase">When will you pay?</span>
                <input
                  type="date"
                  value={date}
                  min={today}
                  max={addDays(today, 60)}
                  onChange={(e) => setDate(e.target.value)}
                  className="mt-1.5 w-full px-4 py-3 border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:border-[#245B92] focus:ring-2 focus:ring-[#245B92]/25"
                />
              </label>
            )}

            {(choice === 'paid' || choice === 'issue') && (
              <label className="block">
                <span className="text-xs font-bold text-slate-500 uppercase">
                  {choice === 'paid' ? 'How did you pay? (optional)' : 'What is the problem?'}
                </span>
                <textarea
                  value={note}
                  maxLength={300}
                  rows={3}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={choice === 'paid' ? 'e.g. UPI on 3 Dec, reference 4521…' : 'e.g. The invoice amount is wrong, or the work isn’t finished yet'}
                  className="mt-1.5 w-full px-4 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-[#245B92] focus:ring-2 focus:ring-[#245B92]/25 resize-none"
                />
              </label>
            )}

            {error && <p className="text-xs font-bold text-red-500">{error}</p>}

            <button
              type="button"
              onClick={send}
              disabled={sending}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-2xl text-white font-bold text-sm shadow-md hover:opacity-95 transition cursor-pointer disabled:opacity-60"
              style={{ background: GRADIENT }}
            >
              {sending ? <><Loader2 size={16} className="animate-spin" /> Sending…</> : 'Send answer'}
            </button>
            <button
              type="button"
              onClick={() => { setChoice(null); setError(''); setNote(''); }}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-bold text-slate-500 hover:text-slate-800 transition cursor-pointer"
            >
              <ArrowLeft size={13} /> Back
            </button>
          </div>
        )}

        <p className="mt-6 text-[11px] text-slate-400 leading-relaxed">
          Your answer goes straight to {from}. It takes one tap and stops repeated reminders.
        </p>
      </div>
    </Shell>
  );
}
