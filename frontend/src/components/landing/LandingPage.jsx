import { CalendarDays, Clock, MapPin, Video } from 'lucide-react';
import { assetUrl } from '../../api/client';
import { formatDate, formatTimeRange } from '../../lib/format';
import { cn, hexToRgba } from '../../lib/utils';
import RegistrationPanel, { BUTTON_RADIUS } from './RegistrationPanel';
import { SECTION_COMPONENTS, sectionHasContent } from './Sections';

/*
 * Renders an event landing page from its saved settings (template, theme, sections).
 * Used in three places so they always look the same:
 *   - the public page (/event/:slug)
 *   - the live preview inside the landing page builder
 *   - the full-screen preview (/dashboard/events/:id/preview)
 *
 * The root has the "@container" class: layouts switch on the width of this box (container
 * queries, e.g. "@4xl:grid-cols-2"), so the builder's mobile preview shows the real mobile layout.
 */

function Heading({ children, template, theme }) {
  if (template === 'minimal') {
    return (
      <h2 className="mb-6 text-sm font-bold uppercase tracking-widest" style={{ color: theme.primaryColor, fontFamily: 'var(--lp-heading-font)' }}>
        {children}
      </h2>
    );
  }
  return (
    <div className={cn('mb-8', template === 'classic' && 'text-center')}>
      <h2 className="text-2xl font-bold @2xl:text-3xl" style={{ fontFamily: 'var(--lp-heading-font)' }}>
        {children}
      </h2>
      <span
        className={cn('mt-3 block h-1 w-14 rounded-full', template === 'classic' && 'mx-auto')}
        style={{ backgroundColor: theme.accentColor }}
      />
    </div>
  );
}

function EventMeta({ event, className }) {
  const items = [
    { icon: CalendarDays, text: formatDate(event.startsAt) },
    { icon: Clock, text: formatTimeRange(event.startsAt, event.endsAt) },
    event.mode === 'online' ? { icon: Video, text: 'Online event' } : { icon: MapPin, text: event.venue },
  ];
  return (
    <ul className={cn('flex flex-wrap gap-x-6 gap-y-2 text-sm', className)}>
      {items.map(({ icon: Icon, text }) => (
        <li key={text} className="flex items-center gap-2">
          <Icon className="h-4 w-4 shrink-0" />
          {text}
        </li>
      ))}
    </ul>
  );
}

function CtaButton({ landingPage, theme, light }) {
  return (
    <a
      href="#register"
      className={cn(
        'inline-block px-7 py-3 font-semibold shadow-lg transition hover:opacity-90',
        BUTTON_RADIUS[theme.buttonStyle]
      )}
      style={light ? { backgroundColor: '#fff', color: theme.primaryColor } : { backgroundColor: theme.primaryColor, color: '#fff' }}
      onClick={(e) => {
        // Scroll inside the preview box too (not only the window)
        e.preventDefault();
        e.currentTarget.closest('[data-landing]')?.querySelector('#register')?.scrollIntoView({ behavior: 'smooth' });
      }}
    >
      {landingPage.ctaText || 'Register Now'}
    </a>
  );
}

function Hero({ event, landingPage, theme }) {
  const image = landingPage.heroImage || event.banner;
  const heading = landingPage.heroHeading || event.name;
  const headingStyle = { fontFamily: 'var(--lp-heading-font)' };
  const logo = event.logo && <img src={assetUrl(event.logo)} alt="" className="h-16 w-16 rounded-xl bg-white object-cover p-1 shadow" />;
  const category = (
    <span className="inline-block rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide" style={{ backgroundColor: theme.accentColor, color: '#111827' }}>
      {event.category}
    </span>
  );

  if (landingPage.template === 'modern') {
    return (
      <header style={{ backgroundColor: hexToRgba(theme.primaryColor, 0.08) }}>
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-14 @3xl:grid-cols-2 @3xl:py-20">
          <div className="space-y-5">
            {logo}
            {category}
            <h1 className="text-4xl font-extrabold leading-tight @3xl:text-5xl" style={headingStyle}>
              {heading}
            </h1>
            {landingPage.heroSubheading && <p className="text-lg opacity-80">{landingPage.heroSubheading}</p>}
            <EventMeta event={event} className="opacity-90" />
            <CtaButton landingPage={landingPage} theme={theme} />
          </div>
          {image ? (
            <img src={assetUrl(image)} alt="" className="aspect-[4/3] w-full rounded-2xl object-cover shadow-xl" />
          ) : (
            <div className="hidden aspect-[4/3] rounded-2xl @3xl:block" style={{ background: `linear-gradient(135deg, ${theme.primaryColor}, ${theme.accentColor})` }} />
          )}
        </div>
      </header>
    );
  }

  if (landingPage.template === 'minimal') {
    return (
      <header className="mx-auto max-w-3xl px-5 pb-6 pt-14">
        <div className="mb-6 flex items-center gap-3">
          {logo}
          {event.organization?.name && <span className="text-sm opacity-70">by {event.organization.name}</span>}
        </div>
        <h1 className="text-4xl font-bold leading-tight @3xl:text-6xl" style={headingStyle}>
          {heading}
        </h1>
        {landingPage.heroSubheading && <p className="mt-4 text-lg opacity-75">{landingPage.heroSubheading}</p>}
        <EventMeta event={event} className="mt-6 opacity-80" />
        <div className="mt-8">
          <CtaButton landingPage={landingPage} theme={theme} />
        </div>
        {image && <img src={assetUrl(image)} alt="" className="mt-10 aspect-[2/1] w-full rounded-xl object-cover" />}
      </header>
    );
  }

  // classic
  return (
    <header
      className="relative flex min-h-[460px] items-center justify-center bg-cover bg-center px-5 py-20 text-center text-white"
      style={{
        backgroundImage: image
          ? `linear-gradient(rgba(0,0,0,.55), rgba(0,0,0,.55)), url("${assetUrl(image)}")`
          : `linear-gradient(135deg, ${theme.primaryColor}, ${hexToRgba(theme.primaryColor, 0.75)})`,
      }}
    >
      <div className="mx-auto max-w-3xl space-y-5">
        {logo && <div className="flex justify-center">{logo}</div>}
        {category}
        <h1 className="text-4xl font-extrabold leading-tight @3xl:text-6xl" style={headingStyle}>
          {heading}
        </h1>
        {landingPage.heroSubheading && <p className="text-lg text-white/90">{landingPage.heroSubheading}</p>}
        <EventMeta event={event} className="justify-center text-white/90" />
        <CtaButton landingPage={landingPage} theme={theme} light />
      </div>
    </header>
  );
}

function EmptySectionHint() {
  return (
    <p className="rounded-lg border-2 border-dashed border-[color:var(--lp-border)] p-6 text-center text-sm opacity-60">
      This section is empty - add content in the editor. (Empty sections are hidden from visitors.)
    </p>
  );
}

export default function LandingPage({ event, landingPage, formFields, mode = 'public' }) {
  const page = landingPage || event.landingPage;
  const { theme, template } = page;
  const isPreview = mode === 'preview';
  const fields = formFields || event.formFields;

  const sections = page.sections.filter((s) => s.visible && (isPreview || sectionHasContent(s, event)));

  const rootStyle = {
    '--lp-heading-font': `'${theme.headingFont}', sans-serif`,
    '--lp-border': hexToRgba(theme.textColor, 0.15),
    backgroundColor: theme.backgroundColor,
    color: theme.textColor,
    fontFamily: `'${theme.fontFamily}', sans-serif`,
  };

  const renderSection = (section) => {
    const Component = SECTION_COMPONENTS[section.type];
    return (
      <>
        <Heading template={template} theme={theme}>
          {section.title}
        </Heading>
        {sectionHasContent(section, event) ? <Component data={section.data} event={event} theme={theme} /> : <EmptySectionHint />}
      </>
    );
  };

  const registration = (
    <RegistrationPanel event={event} formFields={fields} theme={theme} isPreview={isPreview} />
  );

  return (
    <div data-landing className="@container min-h-full" style={rootStyle}>
      {event.registration.code === 'cancelled' && (
        <div className="bg-red-600 px-4 py-2 text-center text-sm font-medium text-white">This event has been cancelled.</div>
      )}

      <Hero event={event} landingPage={page} theme={theme} />

      {template === 'modern' ? (
        <div className="mx-auto grid max-w-6xl gap-12 px-5 py-14 @4xl:grid-cols-[1fr_360px]">
          <div className="min-w-0 space-y-14">
            {sections.map((section) => (
              <section key={section.sectionId}>{renderSection(section)}</section>
            ))}
          </div>
          <aside id="register" className="scroll-mt-4 self-start @4xl:sticky @4xl:top-4">
            {registration}
          </aside>
        </div>
      ) : (
        <>
          {sections.map((section, index) => (
            <section
              key={section.sectionId}
              className={cn('px-5', template === 'minimal' ? 'py-10' : 'py-14')}
              style={template === 'classic' && index % 2 === 0 ? { backgroundColor: hexToRgba(theme.primaryColor, 0.05) } : undefined}
            >
              <div className={cn('mx-auto', template === 'minimal' ? 'max-w-3xl border-t border-[color:var(--lp-border)] pt-10' : 'max-w-5xl')}>
                {renderSection(section)}
              </div>
            </section>
          ))}
          <section id="register" className="scroll-mt-4 px-5 py-14">
            <div className="mx-auto max-w-xl">{registration}</div>
          </section>
        </>
      )}

      <footer className="border-t border-[color:var(--lp-border)] px-5 py-8 text-center text-sm opacity-70">
        {event.organization?.name && <p>Organized by {event.organization.name}</p>}
        <p className="mt-1">Powered by EventHive</p>
      </footer>
    </div>
  );
}
