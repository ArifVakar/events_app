import { ChevronDown, ChevronUp, Lock, Plus, Save, Trash2 } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../api/client';
import FieldEditor from '../../components/builder/FieldEditor';
import { DragHandle, MoveButtons, SortableList, moveItem } from '../../components/builder/SortableList';
import DynamicForm from '../../components/forms/DynamicForm';
import { Badge, Spinner } from '../../components/ui/Feedback';
import { FIELD_PRESETS, FIELD_TYPE_OPTIONS } from '../../lib/constants';
import { OPTION_TYPES, validateAnswers } from '../../lib/formValidation';
import { cn, uid } from '../../lib/utils';
import { useEvent } from './EventLayout';

const typeLabel = (type) => FIELD_TYPE_OPTIONS.find((o) => o.value === type)?.label || type;

/** Remove blank options and empty rules before sending to the API. */
function cleanFields(fields) {
  return fields.map((field) => ({
    ...field,
    label: field.label.trim(),
    options: OPTION_TYPES.includes(field.type) ? field.options.map((o) => o.trim()).filter(Boolean) : [],
    validation: Object.fromEntries(Object.entries(field.validation || {}).filter(([, v]) => v !== null && v !== undefined && !Number.isNaN(v))),
  }));
}

function checkFields(fields) {
  for (const field of fields) {
    if (!field.label) return 'Every field needs a label.';
    if (OPTION_TYPES.includes(field.type) && field.options.length === 0) return `"${field.label}" needs at least one option.`;
    if (new Set(field.options.map((o) => o.toLowerCase())).size !== field.options.length) return `"${field.label}" has duplicate options.`;
  }
  return null;
}

export default function FormBuilder() {
  const { event, setEvent } = useEvent();
  const [fields, setFieldsState] = useState(() => structuredClone(event.formFields));
  const [openId, setOpenId] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  // Preview form state, so the organizer can try the validation
  const [testValues, setTestValues] = useState({});
  const [testErrors, setTestErrors] = useState({});

  const setFields = (next) => {
    setFieldsState(next);
    setDirty(true);
  };
  const updateField = (updated) => setFields(fields.map((f) => (f.fieldId === updated.fieldId ? updated : f)));
  const usedIds = new Set(fields.map((f) => f.fieldId));

  function addField(type) {
    const field = {
      fieldId: `field_${uid()}`,
      label: 'Untitled question',
      type,
      required: false,
      placeholder: '',
      helpText: '',
      options: OPTION_TYPES.includes(type) ? ['Option 1', 'Option 2'] : [],
      validation: {},
    };
    setFields([...fields, field]);
    setOpenId(field.fieldId);
  }

  function addPreset(preset) {
    setFields([...fields, { required: false, placeholder: '', helpText: '', options: [], validation: {}, ...preset }]);
  }

  async function save() {
    const cleaned = cleanFields(fields);
    const problem = checkFields(cleaned);
    if (problem) return toast.error(problem);

    setSaving(true);
    try {
      const { data } = await api.put(`/events/${event._id}/form`, { fields: cleaned });
      setEvent(data.event);
      setFieldsState(structuredClone(data.event.formFields));
      setDirty(false);
      toast.success('Registration form saved.');
    } catch (err) {
      const details = err.response?.data?.details;
      toast.error(details ? Object.values(details)[0] : getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  function testValidation() {
    const { errors } = validateAnswers(cleanFields(fields), testValues);
    setTestErrors(errors);
    if (Object.keys(errors).length === 0) toast.success('All answers are valid!');
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Builder */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">Form fields</h2>
            <p className="text-sm text-gray-500">Choose what to ask participants. Drag to reorder.</p>
          </div>
          <button type="button" className="btn-primary" onClick={save} disabled={saving || !dirty}>
            {saving ? <Spinner /> : <Save className="h-4 w-4" />} Save form
          </button>
        </div>
        {dirty && <p className="rounded-md bg-amber-50 px-3 py-1.5 text-xs text-amber-800">You have unsaved changes.</p>}

        <SortableList
          items={fields}
          getId={(f) => f.fieldId}
          onReorder={setFields}
          renderItem={(field, index, handleProps) => {
            const open = openId === field.fieldId;
            return (
              <div className="rounded-lg border bg-white">
                <div className="flex items-center gap-1 p-2">
                  <DragHandle {...handleProps} />
                  <button type="button" className="min-w-0 flex-1 text-left" onClick={() => setOpenId(open ? null : field.fieldId)}>
                    <p className="flex items-center gap-1.5 truncate text-sm font-medium">
                      {field.locked && <Lock className="h-3.5 w-3.5 text-gray-400" />}
                      {field.label || 'Untitled'}
                      {field.required && <span className="text-red-500">*</span>}
                    </p>
                    <p className="text-xs text-gray-500">{typeLabel(field.type)}</p>
                  </button>
                  <MoveButtons index={index} count={fields.length} onMove={(i, dir) => setFields(moveItem(fields, i, dir))} />
                  <button
                    type="button"
                    className="icon-btn text-red-500"
                    disabled={field.locked}
                    onClick={() => setFields(fields.filter((f) => f.fieldId !== field.fieldId))}
                    aria-label="Remove field"
                    title={field.locked ? 'This field cannot be removed' : 'Remove field'}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                  <button type="button" className="icon-btn" onClick={() => setOpenId(open ? null : field.fieldId)} aria-label="Edit field">
                    {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </button>
                </div>
                {open && (
                  <div className="border-t p-4">
                    <FieldEditor field={field} onChange={updateField} />
                  </div>
                )}
              </div>
            );
          }}
        />

        <div className="card p-4">
          <h3 className="text-sm font-semibold">Quick add</h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {FIELD_PRESETS.map((preset) => (
              <button
                key={preset.fieldId}
                type="button"
                className="btn-secondary btn-sm"
                disabled={usedIds.has(preset.fieldId)}
                onClick={() => addPreset(preset)}
              >
                <Plus className="h-3.5 w-3.5" /> {preset.label}
              </button>
            ))}
          </div>
          <h3 className="mt-4 text-sm font-semibold">Custom field</h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {FIELD_TYPE_OPTIONS.map((type) => (
              <button key={type.value} type="button" className="btn-secondary btn-sm" onClick={() => addField(type.value)}>
                <Plus className="h-3.5 w-3.5" /> {type.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Live preview */}
      <div className="lg:sticky lg:top-6 lg:self-start">
        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">Live preview</h2>
            <Badge color="indigo">{fields.length} fields</Badge>
          </div>
          <DynamicForm
            fields={cleanFields(fields)}
            values={testValues}
            errors={testErrors}
            onChange={(id, value) => {
              setTestValues((prev) => ({ ...prev, [id]: value }));
              setTestErrors((prev) => ({ ...prev, [id]: undefined }));
            }}
          />
          <div className={cn('mt-5 flex gap-2')}>
            <button type="button" className="btn-secondary" onClick={testValidation}>
              Test validation
            </button>
            <button
              type="button"
              className="btn-ghost"
              onClick={() => {
                setTestValues({});
                setTestErrors({});
              }}
            >
              Reset
            </button>
          </div>
          <p className="mt-3 text-xs text-gray-500">
            This form appears automatically on your event page, together with the ticket picker.
          </p>
        </div>
      </div>
    </div>
  );
}
