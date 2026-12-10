import { ExternalLink, Globe, Mail, MapPin, Phone, Sparkles } from 'lucide-react';
import { assetUrl } from '../../api/client';
import { hexToRgba, initials, youtubeEmbedUrl } from '../../lib/utils';

/* One small component per section type. They only read data - no state. */

function Paragraphs({ text }) {
  return <p className="whitespace-pre-line leading-relaxed opacity-90">{text}</p>;
}

function SectionImage({ src }) {
  return src ? <img src={assetUrl(src)} alt="" className="mt-6 w-full rounded-xl object-cover shadow-sm" /> : null;
}

function About({ data, event }) {
  const video = youtubeEmbedUrl(event.promoVideoUrl);
  return (
    <div>
      <Paragraphs text={data.body} />
      <SectionImage src={data.image} />
      {video && (
        <div className="mt-6 aspect-video overflow-hidden rounded-xl">
          <iframe
            src={video}
            title="Event video"
            className="h-full w-full"
            allow="accelerometer; encrypted-media; picture-in-picture"
            allowFullScreen
          />
        </div>
      )}
      {!video && event.promoVideoUrl && (
        <a href={event.promoVideoUrl} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1 font-medium underline">
          Watch the promo video <ExternalLink className="h-4 w-4" />
        </a>
      )}
    </div>
  );
}

function Highlights({ data, theme }) {
  return (
    <div className="grid gap-4 @2xl:grid-cols-2 @4xl:grid-cols-3">
      {data.items.map((item, i) => (
        <div key={i} className="rounded-xl p-5" style={{ backgroundColor: hexToRgba(theme.primaryColor, 0.07) }}>
          <Sparkles className="mb-3 h-6 w-6" style={{ color: theme.accentColor }} />
          <h3 className="font-semibold">{item.title}</h3>
          {item.description && <p className="mt-1 text-sm opacity-80">{item.description}</p>}
        </div>
      ))}
    </div>
  );
}

function Schedule({ data, theme }) {
  return (
    <ol className="space-y-4">
      {data.items.map((item, i) => (
        <li key={i} className="flex gap-4">
          <span
            className="h-fit shrink-0 rounded-md px-2.5 py-1 text-xs font-semibold text-white"
            style={{ backgroundColor: theme.primaryColor }}
          >
            {item.time || '--'}
          </span>
          <div className="border-l-2 pb-2 pl-4" style={{ borderColor: hexToRgba(theme.primaryColor, 0.25) }}>
            <p className="font-semibold">{item.title}</p>
            {item.speaker && <p className="text-sm opacity-70">{item.speaker}</p>}
            {item.description && <p className="mt-1 text-sm opacity-80">{item.description}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}

function Speakers({ data, theme }) {
  return (
    <div className="grid gap-6 @xl:grid-cols-2 @4xl:grid-cols-3">
      {data.items.map((speaker, i) => (
        <div key={i} className="text-center">
          {speaker.photo ? (
            <img src={assetUrl(speaker.photo)} alt={speaker.name} className="mx-auto h-28 w-28 rounded-full object-cover shadow" />
          ) : (
            <span
              className="mx-auto flex h-28 w-28 items-center justify-center rounded-full text-2xl font-bold text-white"
              style={{ backgroundColor: theme.primaryColor }}
            >
              {initials(speaker.name)}
            </span>
          )}
          <p className="mt-3 font-semibold">{speaker.name}</p>
          {speaker.role && <p className="text-sm opacity-70">{speaker.role}</p>}
          {speaker.bio && <p className="mt-2 text-sm opacity-80">{speaker.bio}</p>}
        </div>
      ))}
    </div>
  );
}

function Sponsors({ data }) {
  return (
    <div className="grid grid-cols-2 gap-4 @2xl:grid-cols-3 @4xl:grid-cols-4">
      {data.items.map((sponsor, i) => {
        const content = (
          <>
            {sponsor.logo ? (
              <img src={assetUrl(sponsor.logo)} alt={sponsor.name} className="mx-auto h-14 object-contain" />
            ) : (
              <p className="text-lg font-bold">{sponsor.name}</p>
            )}
            {sponsor.tier && <p className="mt-2 text-xs uppercase tracking-wide opacity-60">{sponsor.tier}</p>}
          </>
        );
        const className = 'flex flex-col items-center justify-center rounded-xl border border-[color:var(--lp-border)] bg-white/50 p-5 text-center';
        return sponsor.url ? (
          <a key={i} href={sponsor.url} target="_blank" rel="noreferrer" className={`${className} hover:shadow`}>
            {content}
          </a>
        ) : (
          <div key={i} className={className}>
            {content}
          </div>
        );
      })}
    </div>
  );
}

function Venue({ data, theme }) {
  const isEmbed = data.mapUrl?.startsWith('https://www.google.com/maps/embed');
  const mapLink = data.mapUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(data.address)}`;
  return (
    <div className="space-y-4">
      {data.address && (
        <p className="flex items-start gap-2 text-lg font-medium">
          <MapPin className="mt-1 h-5 w-5 shrink-0" style={{ color: theme.primaryColor }} />
          {data.address}
        </p>
      )}
      {data.details && <Paragraphs text={data.details} />}
      {isEmbed ? (
        <iframe src={data.mapUrl} title="Map" className="h-72 w-full rounded-xl border-0" loading="lazy" />
      ) : (
        data.address && (
          <a href={mapLink} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium underline">
            Open in Google Maps <ExternalLink className="h-4 w-4" />
          </a>
        )
      )}
    </div>
  );
}

function Faqs({ data }) {
  return (
    <div className="divide-y divide-[color:var(--lp-border)] rounded-xl border border-[color:var(--lp-border)]">
      {data.items.map((faq, i) => (
        <details key={i} className="group p-4">
          <summary className="flex cursor-pointer list-none items-center justify-between font-medium">
            {faq.question}
            <span className="ml-4 transition group-open:rotate-45">+</span>
          </summary>
          <p className="mt-2 whitespace-pre-line text-sm opacity-80">{faq.answer}</p>
        </details>
      ))}
    </div>
  );
}

function Contact({ data, theme }) {
  const rows = [
    data.email && { icon: Mail, text: data.email, href: `mailto:${data.email}` },
    data.phone && { icon: Phone, text: data.phone, href: `tel:${data.phone.replace(/\s/g, '')}` },
    data.website && { icon: Globe, text: data.website.replace(/^https?:\/\//, ''), href: data.website },
  ].filter(Boolean);
  return (
    <div className="space-y-3">
      {rows.map(({ icon: Icon, text, href }) => (
        <a key={href} href={href} target="_blank" rel="noreferrer" className="flex items-center gap-3 hover:underline">
          <Icon className="h-5 w-5" style={{ color: theme.primaryColor }} />
          {text}
        </a>
      ))}
      {data.note && <p className="text-sm opacity-70">{data.note}</p>}
    </div>
  );
}

function Gallery({ data, event }) {
  const images = data.images?.length ? data.images : event.gallery || [];
  return (
    <div className="grid grid-cols-2 gap-3 @2xl:grid-cols-3">
      {images.map((src, i) => (
        <img key={i} src={assetUrl(src)} alt="" className="aspect-[4/3] w-full rounded-lg object-cover" />
      ))}
    </div>
  );
}

function Custom({ data }) {
  return (
    <div>
      <Paragraphs text={data.body} />
      <SectionImage src={data.image} />
    </div>
  );
}

export const SECTION_COMPONENTS = {
  about: About,
  highlights: Highlights,
  schedule: Schedule,
  speakers: Speakers,
  sponsors: Sponsors,
  venue: Venue,
  faqs: Faqs,
  contact: Contact,
  gallery: Gallery,
  custom: Custom,
};

/** Empty sections are hidden on the public page (and shown as placeholders in preview). */
export function sectionHasContent(section, event) {
  const d = section.data || {};
  switch (section.type) {
    case 'about':
      return Boolean(d.body || d.image || event.promoVideoUrl);
    case 'venue':
      return Boolean(d.address || d.details);
    case 'contact':
      return Boolean(d.email || d.phone || d.website || d.note);
    case 'gallery':
      return Boolean(d.images?.length || event.gallery?.length);
    case 'custom':
      return Boolean(d.body || d.image);
    default:
      return Boolean(d.items?.length);
  }
}

