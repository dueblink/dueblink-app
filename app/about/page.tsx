import React from 'react';
import Image from 'next/image';
import { pageMetadata, SITE_URL } from '@/lib/seo';
import { ToolNav, ToolFooter } from '@/components/ToolLayout';
import {
  ArrowRight, CalendarClock, MessageCircle, Hourglass, Target, Mail, ShieldCheck,
  HeartHandshake, Phone, Ban, Sparkles, Globe, MapPin, Code,
} from 'lucide-react';

// Small brand marks drawn inline (the icon library has no brand logos).
function LinkedinIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9h4v12H3zM9 9h3.8v1.7h.05c.53-1 1.83-2.05 3.77-2.05C20.6 8.65 21 11.2 21 14.5V21h-4v-5.8c0-1.4-.03-3.2-1.95-3.2-1.95 0-2.25 1.52-2.25 3.1V21H9z" />
    </svg>
  );
}
function XIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M17.75 3h3.07l-6.7 7.66L22 21h-6.17l-4.83-6.32L5.47 21H2.4l7.17-8.2L2 3h6.33l4.37 5.78zm-1.08 16.2h1.7L7.4 4.73H5.58z" />
    </svg>
  );
}
function InstagramIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
    </svg>
  );
}

// ============================================================
// ABOUT PAGE — why DueBlink exists and who builds it.
// Server page: all text is in the HTML for Google and AI tools.
// Only real facts here. No user counts, no reviews, no claims
// we can't back up.
// ============================================================

export const metadata = pageMetadata({
  title: 'About DueBlink – Why It Exists and Who Builds It',
  description:
    'DueBlink is built in India by Juned Kazi to help agencies, studios and consultants get their pending client payments paid, without awkward chasing.',
  path: '/about',
});

const PHOTO = '/juned-kazi.jpg';

// A real excerpt from DueBlink's reminder engine
// (app/api/automated-reminders/route.ts), shown on the page as proof
// of how it works. Keep it in sync if that code changes.
const CODE_FILE = 'app/api/automated-reminders/route.ts';
const CODE_LINES = [
  '// Pay or Reply: the client said "already paid" or "there\'s a',
  '// problem" -> no automatic reminders until the owner acts.',
  'if (client.followUpHold === "paid" || client.followUpHold === "issue") {',
  '  return false;',
  '}',
  '',
  '// The client promised a date -> wait until that date has passed.',
  'if (',
  '  client.followUpHold === "promise" &&',
  '  client.holdUntil &&',
  '  todayString <= client.holdUntil',
  ') {',
  '  return false;',
  '}',
];

// Tiny colouring for the code box (editor-style colours).
function CodeLine({ line }: { line: string }) {
  if (line.trim().startsWith('//')) {
    return <span className="text-[#7D8BA3] italic">{line}</span>;
  }
  const parts: React.ReactNode[] = [];
  const re = /("[^"]*")|\b(if|return|false|true)\b|\b(client|todayString)\b|(\.\w+)|(===|<=|&&|\|\|)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(line))) {
    if (m.index > last) parts.push(<span key={k++} className="text-[#CBD5E1]">{line.slice(last, m.index)}</span>);
    const cls = m[1] ? 'text-[#F0B27A]' : m[2] ? 'text-[#C792EA]' : m[3] ? 'text-[#7DD3FC]' : m[4] ? 'text-[#5EEAD4]' : 'text-[#F472B6]';
    parts.push(<span key={k++} className={cls}>{m[0]}</span>);
    last = m.index + m[0].length;
  }
  if (last < line.length) parts.push(<span key={k++} className="text-[#CBD5E1]">{line.slice(last)}</span>);
  return <>{parts}</>;
}


// Tells Google and AI tools this page is about DueBlink and its founder.
// The founder @id matches the one on the home page, so they join up.
const aboutStructuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'AboutPage',
      '@id': `${SITE_URL}/about#page`,
      url: `${SITE_URL}/about`,
      name: 'About DueBlink',
      about: { '@id': `${SITE_URL}/#organization` },
      mainEntity: { '@id': `${SITE_URL}/#founder` },
      inLanguage: 'en-IN',
    },
    {
      // DueBlink itself, so "about" and "worksFor" point to a real Organization.
      '@type': 'Organization',
      '@id': `${SITE_URL}/#organization`,
      name: 'DueBlink',
      alternateName: 'Due Blink',
      url: `${SITE_URL}/`,
      logo: `${SITE_URL}/logo.png`,
      sameAs: ['https://www.instagram.com/dueblink', 'https://x.com/DueBlink'],
      founder: { '@id': `${SITE_URL}/#founder` },
    },
    {
      '@type': 'Person',
      '@id': `${SITE_URL}/#founder`,
      name: 'Juned Kazi',
      jobTitle: 'Founder, DueBlink',
      image: `${SITE_URL}${PHOTO}`,
      url: 'https://junedkazi.in',
      worksFor: { '@id': `${SITE_URL}/#organization` },
      sameAs: [
        'https://junedkazi.in',
        'https://www.linkedin.com/in/juned-kazi-793640445',
        'https://x.com/JunedKazii',
        'https://www.instagram.com/junedkaziiii',
      ],
    },
  ],
};

const DOES = [
  { icon: Target, title: 'Tells you who to chase today', text: 'One list every morning: which client, how late, and how firm the next message should be.' },
  { icon: CalendarClock, title: 'Follows up on time', text: 'On the due date, day 3 and day 7, each message a little firmer. In English, Hinglish, Hindi or Marathi.' },
  { icon: MessageCircle, title: 'Lets your client answer in one tap', text: 'Pay now, promise a date, or report a problem. No more reminders that disappear into silence.' },
  { icon: Hourglass, title: 'Knows when to wait, and when to stop', text: 'Reminders pause when a client promises a date. After 3 ignored reminders, it suggests a call or a formal notice instead.' },
];

const BELIEFS = [
  { icon: HeartHandshake, title: 'Polite and firm beats aggressive.', text: 'Your clients are relationships, not debts. Every message is written to get paid and keep the client.' },
  { icon: Phone, title: 'More emails are not the answer.', text: 'After 3 reminders, a call or a split payment works better than a fourth email. So DueBlink stops and tells you what to try.' },
  { icon: MessageCircle, title: 'Make it easy to reply.', text: 'Most clients go quiet because replying is awkward. One tap removes the excuse.' },
  { icon: ShieldCheck, title: 'Your data stays yours.', text: 'DueBlink never touches your bank account. If you connect Gmail, it can only send, never read your inbox.' },
  { icon: Ban, title: 'No fake numbers.', text: 'No made-up user counts, no fake reviews, no promises we can’t keep. DueBlink can’t guarantee payment, and we say so.' },
];

export default function AboutPage() {
  const card = 'bg-white border border-slate-200 rounded-2xl p-5 sm:p-6';
  const h2 = 'text-xl sm:text-2xl font-black text-[#0F172A]';

  return (
    <div className="min-h-screen bg-white text-[#0F172A] antialiased" suppressHydrationWarning={true}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(aboutStructuredData).replace(/</g, '\\u003c') }}
      />

      <ToolNav />

      {/* --- HERO: photo + who and why --- */}
      <section className="relative overflow-hidden py-12 sm:py-20 px-4 border-b border-slate-100" suppressHydrationWarning={true}>
        <div className="pointer-events-none absolute -top-24 right-0 h-72 w-[36rem] max-w-full rounded-full bg-gradient-to-r from-[#245B92]/10 to-[#20B8BE]/10 blur-3xl" aria-hidden="true" />
        <div className="relative max-w-5xl mx-auto grid md:grid-cols-12 gap-10 md:gap-14 items-center" suppressHydrationWarning={true}>
          <div className="relative mx-auto w-full max-w-xs sm:max-w-sm md:max-w-none md:col-span-5" suppressHydrationWarning={true}>
            <div className="absolute -inset-3 rounded-[2rem] opacity-80" style={{ background: 'linear-gradient(135deg, #245B92, #20B8BE)' }} aria-hidden="true" />
            <div className="relative rounded-[1.6rem] overflow-hidden bg-slate-100 shadow-xl" suppressHydrationWarning={true}>
              <Image
                src={PHOTO}
                alt="Juned Kazi, founder of DueBlink"
                width={800}
                height={999}
                priority
                className="w-full h-auto object-cover"
              />
            </div>
            <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap bg-white border border-slate-200 rounded-2xl px-4 py-2.5 shadow-lg flex items-center gap-2.5" suppressHydrationWarning={true}>
              <span className="w-2 h-2 rounded-full bg-[#20B8BE]" aria-hidden="true" />
              <span className="text-xs font-black">Juned Kazi</span>
              <span className="text-xs font-semibold text-slate-500">Founder, DueBlink</span>
            </div>
          </div>

          <div className="space-y-5 text-center md:text-left pt-4 md:pt-0 md:col-span-7" suppressHydrationWarning={true}>
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-4 py-1.5 text-xs font-bold text-slate-500">
              <Sparkles size={13} className="text-[#245B92]" />
              About DueBlink
            </div>
            <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-[1.1]">
              The work is done.{' '}
              <span className="bg-gradient-to-r from-[#1C2E8F] to-[#2BB6A8] bg-clip-text text-transparent">You should get paid for it.</span>
            </h1>
            <p className="text-sm sm:text-base text-slate-600 font-medium leading-relaxed max-w-xl mx-auto md:mx-0">
              DueBlink helps Indian agencies, studios and consultants get their pending client payments paid. It remembers who owes you, follows up on time, and lets your client answer in one tap, so you don&apos;t have to chase.
            </p>
            <p className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500">
              <MapPin size={13} className="text-[#20B8BE]" /> Built in India by one person
            </p>
          </div>
        </div>
      </section>

      {/* --- STORY --- */}
      <section className="py-14 sm:py-20 px-4 border-b border-slate-100" suppressHydrationWarning={true}>
        <div className="max-w-2xl mx-auto space-y-5" suppressHydrationWarning={true}>
          <h2 className={h2}>Why I built DueBlink</h2>
          <div className="space-y-4 text-sm sm:text-base text-slate-600 font-medium leading-relaxed">
            <p>
              Hi, I&apos;m Juned Kazi. I build software products, and I kept hearing the same thing from agency and studio owners: <span className="text-[#0F172A] font-bold">&ldquo;I sent the bill. They saw it. Nobody replied.&rdquo;</span>
            </p>
            <p>
              Most of them don&apos;t lose money because clients refuse to pay. They lose it because nobody follows up. The work is done, the bill goes out, the client goes quiet, and chasing feels awkward. So reminders go out late, or not at all.
            </p>
            <p>
              The tools didn&apos;t fit. Invoicing software only follows up on bills made inside it, and most small teams send bills from Word, PDF or WhatsApp. ChatGPT can write one polite message, but it forgets the next day and never follows up on its own.
            </p>
            <p>
              So I built DueBlink: a simple place that remembers every pending payment, tells you who to chase today, follows up on time, and gives your client an easy way to answer instead of ignoring you.
            </p>
          </div>
        </div>
      </section>

      {/* --- INSIDE THE CODE: a real excerpt, in an editor-style box --- */}
      <section className="py-14 sm:py-20 px-4 border-b border-slate-100" suppressHydrationWarning={true}>
        <div className="max-w-3xl mx-auto space-y-6" suppressHydrationWarning={true}>
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-4 py-1.5 text-xs font-bold text-slate-500">
              <Code size={13} className="text-[#245B92]" />
              Built from scratch
            </div>
            <h2 className={h2}>A look inside DueBlink</h2>
            <p className="text-sm text-slate-500 font-medium max-w-xl mx-auto">
              Real code from the reminder engine. When your client promises a date, DueBlink waits. When they say they&apos;ve paid or there&apos;s a problem, it stops and lets you decide.
            </p>
          </div>

          <figure className="rounded-2xl overflow-hidden shadow-2xl shadow-[#0F172A]/20 ring-1 ring-[#0F172A]/10" suppressHydrationWarning={true}>
            <div className="flex items-center gap-3 bg-[#1E293B] px-4 py-3" suppressHydrationWarning={true}>
              <div className="flex gap-1.5" aria-hidden="true">
                <span className="w-3 h-3 rounded-full bg-[#FF5F57]" />
                <span className="w-3 h-3 rounded-full bg-[#FEBC2E]" />
                <span className="w-3 h-3 rounded-full bg-[#28C840]" />
              </div>
              <span className="min-w-0 truncate text-[11px] sm:text-xs font-semibold text-slate-400 font-mono">{CODE_FILE}</span>
            </div>
            <pre className="bg-[#0F172A] px-4 sm:px-6 py-5 overflow-x-auto text-[11px] sm:text-[13px] leading-6 font-mono" suppressHydrationWarning={true}>
              <code>
                {CODE_LINES.map((line, i) => (
                  <div key={i} className="flex">
                    <span className="w-8 shrink-0 select-none text-right pr-4 text-slate-600">{i + 1}</span>
                    <span className="whitespace-pre"><CodeLine line={line} /></span>
                  </div>
                ))}
              </code>
            </pre>
            <figcaption className="bg-[#0F172A] border-t border-white/5 px-4 sm:px-6 py-3 text-[11px] font-semibold text-slate-400 flex flex-wrap gap-x-4 gap-y-1">
              <span>Next.js</span><span>TypeScript</span><span>Firebase</span><span>OpenAI</span><span>Gmail API</span><span>Vercel</span>
            </figcaption>
          </figure>
        </div>
      </section>

      {/* --- WHAT IT DOES --- */}
      <section className="py-14 sm:py-20 px-4 border-b border-slate-100 bg-slate-50/60" suppressHydrationWarning={true}>
        <div className="max-w-4xl mx-auto space-y-8" suppressHydrationWarning={true}>
          <div className="text-center space-y-2">
            <h2 className={h2}>What DueBlink does</h2>
            <p className="text-sm text-slate-500 font-medium">For teams that do project or monthly work for business clients.</p>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            {DOES.map(({ icon: Icon, title, text }) => (
              <div key={title} className={`${card} flex gap-4`}>
                <span className="w-10 h-10 shrink-0 rounded-xl bg-gradient-to-br from-[#245B92]/10 to-[#20B8BE]/15 flex items-center justify-center text-[#245B92]">
                  <Icon size={18} />
                </span>
                <div className="space-y-1 min-w-0">
                  <h3 className="text-sm font-black text-[#0F172A]">{title}</h3>
                  <p className="text-xs text-slate-600 font-medium leading-relaxed">{text}</p>
                </div>
              </div>
            ))}
          </div>
          <p className="text-center text-xs text-slate-500 font-medium">
            Made for agencies, studios, consultants, developers, video editors, photographers, interior designers and architects in India.
          </p>
        </div>
      </section>

      {/* --- BELIEFS --- */}
      <section className="py-14 sm:py-20 px-4 border-b border-slate-100" suppressHydrationWarning={true}>
        <div className="max-w-3xl mx-auto space-y-8" suppressHydrationWarning={true}>
          <div className="text-center space-y-2">
            <h2 className={h2}>What DueBlink believes</h2>
            <p className="text-sm text-slate-500 font-medium">The rules every feature is built on.</p>
          </div>
          <ul className="space-y-3">
            {BELIEFS.map(({ icon: Icon, title, text }) => (
              <li key={title} className={`${card} flex gap-4`}>
                <Icon size={18} className="shrink-0 mt-0.5 text-[#20B8BE]" />
                <div className="space-y-1 min-w-0">
                  <p className="text-sm font-black text-[#0F172A]">{title}</p>
                  <p className="text-xs text-slate-600 font-medium leading-relaxed">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* --- WHO'S BEHIND IT --- */}
      <section className="py-14 sm:py-20 px-4 border-b border-slate-100 bg-slate-50/60" suppressHydrationWarning={true}>
        <div className="max-w-3xl mx-auto" suppressHydrationWarning={true}>
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row gap-6 items-center sm:items-start text-center sm:text-left shadow-xs" suppressHydrationWarning={true}>
            <Image
              src={PHOTO}
              alt="Juned Kazi"
              width={112}
              height={112}
              className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover object-top shrink-0 ring-4 ring-slate-50"
            />
            <div className="space-y-3 min-w-0">
              <div>
                <h2 className="text-lg sm:text-xl font-black text-[#0F172A]">Who&apos;s behind DueBlink</h2>
                <p className="text-xs font-bold text-[#20B8BE] mt-0.5">Juned Kazi, Founder</p>
              </div>
              <p className="text-sm text-slate-600 font-medium leading-relaxed">
                DueBlink is built and run by one person, from the design and code to support. When you write to support, I read it myself, and most of what DueBlink does today came from conversations with people chasing payments.
              </p>
              <div className="flex flex-wrap justify-center sm:justify-start gap-2 pt-1">
                <a href="https://junedkazi.in" target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#245B92] bg-[#245B92]/5 border border-[#245B92]/15 px-3 py-2 rounded-xl hover:bg-[#245B92]/10 transition">
                  <Globe size={14} /> junedkazi.in
                </a>
                <a href="https://www.linkedin.com/in/juned-kazi-793640445" target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#245B92] bg-[#245B92]/5 border border-[#245B92]/15 px-3 py-2 rounded-xl hover:bg-[#245B92]/10 transition">
                  <LinkedinIcon /> LinkedIn
                </a>
                <a href="https://x.com/JunedKazii" target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#245B92] bg-[#245B92]/5 border border-[#245B92]/15 px-3 py-2 rounded-xl hover:bg-[#245B92]/10 transition">
                  <XIcon /> @JunedKazii
                </a>
              </div>
              <div className="pt-3 border-t border-slate-100 flex flex-wrap justify-center sm:justify-start items-center gap-x-4 gap-y-2 text-xs font-bold text-slate-500">
                <span>Follow DueBlink:</span>
                <a href="https://www.instagram.com/dueblink" target="_blank" rel="noopener" className="inline-flex items-center gap-1 hover:text-[#245B92] transition">
                  <InstagramIcon /> @dueblink
                </a>
                <a href="https://x.com/DueBlink" target="_blank" rel="noopener" className="inline-flex items-center gap-1 hover:text-[#245B92] transition">
                  <XIcon /> @DueBlink
                </a>
                <a href="mailto:support@dueblink.com" className="inline-flex items-center gap-1 hover:text-[#245B92] transition">
                  <Mail size={14} /> support@dueblink.com
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* --- CTA --- */}
      <section className="py-14 sm:py-20 px-4">
        <div className="max-w-2xl mx-auto">
          <div className="rounded-3xl p-8 sm:p-10 text-center text-white space-y-4" style={{ background: 'linear-gradient(to right, #245B92, #20B8BE)' }}>
            <h2 className="text-xl sm:text-2xl font-black">Stop chasing. Start getting answers.</h2>
            <p className="text-sm text-white/85 font-medium max-w-md mx-auto">
              Add your first pending payment in 2 minutes. Free to start, no credit card needed.
            </p>
            <a
              href="/create-account"
              className="inline-flex items-center gap-2 bg-white text-[#0F172A] px-6 py-3 rounded-xl font-bold text-sm shadow-md hover:opacity-95 transition"
            >
              Start tracking my payments <ArrowRight size={16} />
            </a>
          </div>
        </div>
      </section>

      <ToolFooter />
    </div>
  );
}
