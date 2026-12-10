import {
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Monitor,
  Plus,
  Save,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { api, getErrorMessage } from '../../api/client';
import SectionEditor from '../../components/builder/SectionEditor';
import { DragHandle, MoveButtons, SortableList, moveItem } from '../../components/builder/SortableList';
import LandingPage from '../../components/landing/LandingPage';
import { ErrorState, PageLoader, Spinner } from '../../components/ui/Feedback';
import { SelectInput, TextArea, TextInput } from '../../components/ui/FormControls';
import ImageUpload from '../../components/ui/ImageUpload';
import { BUTTON_STYLES, COLOR_PRESETS, FONTS, SECTION_TYPES, TEMPLATES, emptySectionData } from '../../lib/constants';
import { cn, uid } from '../../lib/utils';
import { useEvent } from './EventLayout';

const COLOR_FIELDS = [
  { key: 'primaryColor', label: 'Primary' },
  { key: 'accentColor', label: 'Accent' },
  { key: 'backgroundColor', label: 'Background' },
  { key: 'textColor', label: 'Text' },
];

function ColorInput({ label, value, onChange }) {
  return (
    <div>
      <span className="label">{label}</span>
      <div className="flex items-center gap-2">
        <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="h-9 w-10 cursor-pointer rounded border" />
        <input
          className="input font-mono"
          value={value}
          maxLength={7}
          onChange={(e) => onChange(e.target.value)}
          pattern="#[0-9a-fA-F]{6}"
        />
      </div>
    </div>
  );
}

/** "Design" tab: template, colors, fonts, buttons. */
function DesignPanel({ page, setPage }) {
  const setTheme = (changes) => setPage({ ...page, theme: { ...page.theme, ...changes } });

  return (
    <div className="space-y-6">
      <div>
        <h3 className="mb-2 font-semibold">Template</h3>
        <div className="grid gap-2">
          {TEMPLATES.map((template) => (
            <button
              key={template.id}
              type="button"
              onClick={() => setPage({ ...page, template: template.id })}
              className={cn(
                'rounded-lg border p-3 text-left',
                page.template === template.id ? 'border-2 border-indigo-600 bg-indigo-50' : 'hover:bg-gray-50'
              )}
            >
              <p className="font-medium">{template.name}</p>
              <p className="text-xs text-gray-500">{template.description}</p>
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-2 font-semibold">Colors</h3>
        <div className="mb-3 flex flex-wrap gap-2">
          {COLOR_PRESETS.map(({ name, ...colors }) => (
            <button
              key={name}
              type="button"
              title={name}
              onClick={() => setTheme(colors)}
              className="flex items-center gap-1 rounded-full border px-2 py-1 text-xs hover:bg-gray-50"
            >
              <span className="h-3 w-3 rounded-full" style={{ backgroundColor: colors.primaryColor }} />
              {name}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          {COLOR_FIELDS.map(({ key, label }) => (
            <ColorInput key={key} label={label} value={page.theme[key]} onChange={(value) => setTheme({ [key]: value })} />
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-2 font-semibold">Fonts</h3>
        <div className="grid grid-cols-2 gap-3">
          <SelectInput label="Headings" value={page.theme.headingFont} options={FONTS} onChange={(e) => setTheme({ headingFont: e.target.value })} />
          <SelectInput label="Body text" value={page.theme.fontFamily} options={FONTS} onChange={(e) => setTheme({ fontFamily: e.target.value })} />
        </div>
      </div>

      <div>
        <h3 className="mb-2 font-semibold">Button style</h3>
        <div className="grid grid-cols-3 gap-2">
          {BUTTON_STYLES.map((style) => (
            <button
              key={style.id}
              type="button"
              onClick={() => setTheme({ buttonStyle: style.id })}
              className={cn(
                'border px-3 py-2 text-sm',
                style.id === 'pill' ? 'rounded-full' : style.id === 'square' ? 'rounded-none' : 'rounded-lg',
                page.theme.buttonStyle === style.id ? 'border-indigo-600 bg-indigo-50 font-medium text-indigo-700' : 'hover:bg-gray-50'
              )}
            >
              {style.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/** "Content" tab: hero texts + list of sections. */
function ContentPanel({ page, setPage }) {
  const [openId, setOpenId] = useState(null);
  const [adding, setAdding] = useState(false);

  const setSections = (sections) => setPage({ ...page, sections });
  const updateSection = (updated) => setSections(page.sections.map((s) => (s.sectionId === updated.sectionId ? updated : s)));
  const removeSection = (id) => setSections(page.sections.filter((s) => s.sectionId !== id));

  function addSection(type) {
    const section = { sectionId: uid(), type, title: SECTION_TYPES[type].label, visible: true, data: emptySectionData(type) };
    setSections([...page.sections, section]);
    setOpenId(section.sectionId);
    setAdding(false);
  }

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <h3 className="font-semibold">Header</h3>
        <TextInput label="Heading" value={page.heroHeading} maxLength={150} onChange={(e) => setPage({ ...page, heroHeading: e.target.value })} />
        <TextArea label="Subheading" rows={2} maxLength={300} value={page.heroSubheading} onChange={(e) => setPage({ ...page, heroSubheading: e.target.value })} />
        <TextInput label="Button text" value={page.ctaText} maxLength={40} onChange={(e) => setPage({ ...page, ctaText: e.target.value })} />
        <ImageUpload
          label="Header image"
          value={page.heroImage}
          onChange={(url) => setPage({ ...page, heroImage: url })}
          hint="Leave empty to use the event banner."
        />
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="font-semibold">Sections</h3>
          <span className="text-xs text-gray-500">Drag or use arrows to reorder</span>
        </div>

        <SortableList
          items={page.sections}
          getId={(s) => s.sectionId}
          onReorder={setSections}
          renderItem={(section, index, handleProps) => {
            const open = openId === section.sectionId;
            return (
              <div className={cn('rounded-lg border bg-white', !section.visible && 'opacity-60')}>
                <div className="flex items-center gap-1 p-2">
                  <DragHandle {...handleProps} />
                  <button
                    type="button"
                    className="min-w-0 flex-1 text-left"
                    onClick={() => setOpenId(open ? null : section.sectionId)}
                  >
                    <p className="truncate text-sm font-medium">{section.title}</p>
                    <p className="text-xs text-gray-500">{SECTION_TYPES[section.type].label}</p>
                  </button>
                  <MoveButtons index={index} count={page.sections.length} onMove={(i, dir) => setSections(moveItem(page.sections, i, dir))} />
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => updateSection({ ...section, visible: !section.visible })}
                    aria-label={section.visible ? 'Hide section' : 'Show section'}
                    title={section.visible ? 'Hide' : 'Show'}
                  >
                    {section.visible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                  </button>
                  <button type="button" className="icon-btn text-red-500" onClick={() => removeSection(section.sectionId)} aria-label="Delete section">
                    <Trash2 className="h-4 w-4" />
                  </button>
                  <button type="button" className="icon-btn" onClick={() => setOpenId(open ? null : section.sectionId)} aria-label="Edit section">
                    {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </button>
                </div>
                {open && (
                  <div className="border-t p-3">
                    <SectionEditor section={section} onChange={updateSection} />
                  </div>
                )}
              </div>
            );
          }}
        />

        {page.sections.length === 0 && <p className="py-4 text-center text-sm text-gray-500">No sections yet. Add one below.</p>}

        {adding ? (
          <div className="mt-3 grid grid-cols-2 gap-2 rounded-lg border bg-gray-50 p-3">
            {Object.entries(SECTION_TYPES).map(([type, config]) => (
              <button key={type} type="button" className="btn-secondary btn-sm justify-start" onClick={() => addSection(type)}>
                {config.label}
              </button>
            ))}
            <button type="button" className="btn-ghost btn-sm col-span-2" onClick={() => setAdding(false)}>
              Cancel
            </button>
          </div>
        ) : (
          <button type="button" className="btn-secondary mt-3 w-full" onClick={() => setAdding(true)}>
            <Plus className="h-4 w-4" /> Add section
          </button>
        )}
      </div>
    </div>
  );
}

export default function LandingBuilder() {
  const { event, setEvent } = useEvent();
  const [previewEvent, setPreviewEvent] = useState(null);
  const [page, setPageState] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [tab, setTab] = useState('content');
  const [device, setDevice] = useState('desktop');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // The preview endpoint gives the event in the same shape visitors get
  useEffect(() => {
    api
      .get(`/events/${event._id}/preview`)
      .then(({ data }) => {
        setPreviewEvent(data.event);
        setPageState(structuredClone(data.event.landingPage));
      })
      .catch((err) => setError(getErrorMessage(err)));
  }, [event._id]);

  // Warn before closing the tab with unsaved changes
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const setPage = (next) => {
    setPageState(next);
    setDirty(true);
  };

  async function save() {
    const badColor = Object.values(page.theme).find((v) => typeof v === 'string' && v.startsWith('#') && !/^#[0-9a-fA-F]{6}$/.test(v));
    if (badColor) return toast.error(`"${badColor}" is not a valid color. Use the format #4f46e5.`);
    if (!page.ctaText.trim()) return toast.error('Button text is required.');

    setSaving(true);
    try {
      const { data } = await api.put(`/events/${event._id}/landing-page`, page);
      setEvent(data.event);
      setDirty(false);
      toast.success('Landing page saved.');
    } catch (err) {
      const details = err.response?.data?.details;
      toast.error(details ? `${getErrorMessage(err)} (${Object.values(details)[0]})` : getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  if (error) return <ErrorState message={error} />;
  if (!page) return <PageLoader />;

  return (
    <div className="grid gap-5 xl:grid-cols-[400px_1fr]">
      {/* Editor */}
      <div className="card flex flex-col xl:max-h-[calc(100vh-120px)]">
        <div className="flex items-center gap-2 border-b p-3">
          <div className="flex flex-1 rounded-lg bg-gray-100 p-1">
            {['content', 'design'].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={cn('flex-1 rounded-md py-1.5 text-sm font-medium capitalize', tab === t ? 'bg-white shadow-sm' : 'text-gray-600')}
              >
                {t}
              </button>
            ))}
          </div>
          <button type="button" className="btn-primary" onClick={save} disabled={saving || !dirty}>
            {saving ? <Spinner /> : <Save className="h-4 w-4" />} Save
          </button>
        </div>
        {dirty && <p className="bg-amber-50 px-4 py-1.5 text-xs text-amber-800">You have unsaved changes.</p>}
        <div className="flex-1 overflow-y-auto p-4">
          {tab === 'content' ? <ContentPanel page={page} setPage={setPage} /> : <DesignPanel page={page} setPage={setPage} />}
        </div>
      </div>

      {/* Live preview */}
      <div className="card flex flex-col overflow-hidden">
        <div className="flex items-center justify-between border-b px-4 py-2">
          <span className="text-sm font-medium text-gray-600">Live preview</span>
          <div className="flex items-center gap-1">
            <button type="button" className={cn('icon-btn', device === 'desktop' && 'bg-gray-100 text-gray-900')} onClick={() => setDevice('desktop')} aria-label="Desktop preview">
              <Monitor className="h-4 w-4" />
            </button>
            <button type="button" className={cn('icon-btn', device === 'mobile' && 'bg-gray-100 text-gray-900')} onClick={() => setDevice('mobile')} aria-label="Mobile preview">
              <Smartphone className="h-4 w-4" />
            </button>
            <Link to={`/dashboard/events/${event._id}/preview`} className="btn-ghost btn-sm" title="Saved version, full screen">
              Full screen
            </Link>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto bg-gray-100 p-3 xl:max-h-[calc(100vh-170px)]">
          <div className={cn('mx-auto overflow-hidden rounded-lg bg-white shadow', device === 'mobile' ? 'max-w-[390px]' : 'w-full')}>
            <LandingPage event={previewEvent} landingPage={page} formFields={event.formFields} mode="preview" />
          </div>
        </div>
      </div>
    </div>
  );
}
