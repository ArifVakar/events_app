import { Plus, Trash2, X } from 'lucide-react';
import { assetUrl } from '../../api/client';
import { SECTION_TYPES } from '../../lib/constants';
import { TextArea, TextInput } from '../ui/FormControls';
import ImageUpload from '../ui/ImageUpload';
import { MoveButtons, moveItem } from './SortableList';

/** One input described by the config in lib/constants.js (text, textarea or image). */
function ConfigInput({ config, value, onChange }) {
  if (config.type === 'image') {
    return <ImageUpload label={config.label} value={value} onChange={onChange} aspect={config.aspect} />;
  }
  const Component = config.type === 'textarea' ? TextArea : TextInput;
  return (
    <Component
      label={config.label}
      placeholder={config.placeholder}
      hint={config.hint}
      rows={3}
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

/** Repeatable items: schedule sessions, speakers, sponsors, FAQs... */
function ListEditor({ list, items, onChange }) {
  const update = (index, key, value) => onChange(items.map((item, i) => (i === index ? { ...item, [key]: value } : item)));
  const add = () => onChange([...items, Object.fromEntries(list.fields.map((f) => [f.key, '']))]);
  const remove = (index) => onChange(items.filter((_, i) => i !== index));

  return (
    <div className="space-y-3">
      {items.map((item, index) => (
        <div key={index} className="rounded-lg border bg-gray-50 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase text-gray-500">
              {list.itemLabel} {index + 1}
            </span>
            <div className="flex">
              <MoveButtons index={index} count={items.length} onMove={(i, dir) => onChange(moveItem(items, i, dir))} />
              <button type="button" className="icon-btn text-red-500" onClick={() => remove(index)} aria-label="Remove">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="space-y-3">
            {list.fields.map((field) => (
              <ConfigInput key={field.key} config={field} value={item[field.key]} onChange={(v) => update(index, field.key, v)} />
            ))}
          </div>
        </div>
      ))}
      <button type="button" className="btn-secondary btn-sm w-full" onClick={add}>
        <Plus className="h-4 w-4" /> Add {list.itemLabel.toLowerCase()}
      </button>
    </div>
  );
}

function ImageListEditor({ images, onChange }) {
  return (
    <div className="space-y-3">
      {images.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {images.map((src, index) => (
            <div key={src + index} className="relative">
              <img src={assetUrl(src)} alt="" className="aspect-square w-full rounded-md object-cover" />
              <button
                type="button"
                className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white"
                onClick={() => onChange(images.filter((_, i) => i !== index))}
                aria-label="Remove image"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}
      <ImageUpload label="Add image" value="" onChange={(url) => url && onChange([...images, url])} />
    </div>
  );
}

/** Editor for one landing page section, driven by SECTION_TYPES. */
export default function SectionEditor({ section, onChange }) {
  const config = SECTION_TYPES[section.type];
  const setData = (key, value) => onChange({ ...section, data: { ...section.data, [key]: value } });

  return (
    <div className="space-y-4">
      <TextInput label="Section title" value={section.title} onChange={(e) => onChange({ ...section, title: e.target.value })} />

      {config.fields?.map((field) => (
        <ConfigInput key={field.key} config={field} value={section.data[field.key]} onChange={(v) => setData(field.key, v)} />
      ))}

      {config.list && (
        <ListEditor list={config.list} items={section.data[config.list.key] || []} onChange={(items) => setData(config.list.key, items)} />
      )}

      {config.imageList && (
        <ImageListEditor images={section.data[config.imageList] || []} onChange={(images) => setData(config.imageList, images)} />
      )}
    </div>
  );
}
