import { pageMetadata } from '@/lib/seo';
import HomeClient from './HomeClient';
import { HOME_FAQS } from '@/lib/homeFaqs';

// Home page: Google title, description and the canonical address
// (https://www.dueblink.com/), so Google treats every version of the
// home page as one page. The page itself lives in HomeClient.tsx.
export const metadata = pageMetadata({
  title: 'DueBlink – Get Your Pending Client Payments Paid',
  description:
    "DueBlink tracks who owes you, sends polite payment reminders on WhatsApp and email on time, and tells you what to do when a client goes quiet. For agencies, studios and consultants, in India and worldwide. Free to start.",
  path: '/',
});

// ==================================================
// SCHEMA MARKUP — tells Google, Bing and AI tools (ChatGPT, Copilot,
// Gemini) exactly what DueBlink is, who makes it and what it costs.
// Visitors never see this; only search engines read it.
// Only real facts here (no ratings or user counts).
// If prices change, update the numbers in "offers" below.
// ==================================================
const SITE_URL = 'https://www.dueblink.com';

const schema = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${SITE_URL}/#organization`,
      name: 'DueBlink',
      alternateName: 'Due Blink',
      url: `${SITE_URL}/`,
      logo: `${SITE_URL}/logo.png`,
      // DueBlink's own social pages (tells Google they are the same brand).
      sameAs: ['https://www.instagram.com/dueblink', 'https://x.com/DueBlink'],
      founder: { '@id': `${SITE_URL}/#founder` },
      email: 'support@dueblink.com',
      areaServed: 'Worldwide',
      contactPoint: {
        '@type': 'ContactPoint',
        contactType: 'customer support',
        email: 'support@dueblink.com',
      },
    },
    {
      '@type': 'Person',
      '@id': `${SITE_URL}/#founder`,
      name: 'Juned Kazi',
      url: 'https://junedkazi.in',
      jobTitle: 'Founder, DueBlink',
      image: `${SITE_URL}/juned-kazi.jpg`,
      sameAs: [
        'https://junedkazi.in',
        'https://www.linkedin.com/in/juned-kazi-793640445',
        'https://x.com/JunedKazii',
        'https://www.instagram.com/junedkaziiii',
      ],
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      name: 'DueBlink',
      url: `${SITE_URL}/`,
      inLanguage: 'en-IN',
      publisher: { '@id': `${SITE_URL}/#organization` },
    },
    {
      '@type': 'SoftwareApplication',
      '@id': `${SITE_URL}/#app`,
      name: 'DueBlink',
      url: `${SITE_URL}/`,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web browser',
      description:
        'DueBlink tracks which clients still owe you, writes polite payment reminders for WhatsApp and email, sends a friendly heads-up 3 days before the due date and automatic follow-ups on the due date, 7 days after and 14 days after, and shows what to do when a client stops replying. Made for agencies, studios and consultants, in India and worldwide.',
      featureList: [
        'Client and due date tracking dashboard',
        'Today list of who to follow up, and how firmly',
        'One-tap WhatsApp, email and SMS reminders',
        'Pay or Reply link: the client can pay, promise a date or report a problem in one tap',
        'Reminders pause when the client promises a date, and resume if the date is missed',
        'Automatic email follow-ups (due date, +3 days, +7 days)',
        'Send automatic reminders from your own Gmail',
        'AI-written reminders in English, Hinglish, Hindi or Marathi',
        'Next steps for stalled clients: call, split payment, formal notice',
        'MSME late payment interest calculator',
      ],
      publisher: { '@id': `${SITE_URL}/#organization` },
      offers: [
        {
          '@type': 'Offer',
          name: 'Free',
          price: '0',
          priceCurrency: 'INR',
          url: `${SITE_URL}/pricing`,
        },
        {
          '@type': 'Offer',
          name: 'Pro Monthly',
          price: '299',
          priceCurrency: 'INR',
          url: `${SITE_URL}/pricing`,
        },
        {
          '@type': 'Offer',
          name: 'Pro Yearly',
          price: '2499',
          priceCurrency: 'INR',
          url: `${SITE_URL}/pricing`,
        },
      ],
    },
    {
      '@type': 'FAQPage',
      '@id': `${SITE_URL}/#faq`,
      mainEntity: HOME_FAQS.map((faq) => ({
        '@type': 'Question',
        name: faq.q,
        acceptedAnswer: { '@type': 'Answer', text: faq.a },
      })),
    },
  ],
};

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }}
      />
      <HomeClient />
    </>
  );
}
