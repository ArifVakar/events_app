import { Lock } from 'lucide-react';
import { FIELD_TYPE_OPTIONS } from '../../lib/constants';
import { OPTION_TYPES } from '../../lib/formValidation';
import { SelectInput, TextArea, TextInput, Toggle } from '../ui/FormControls';

const numberOrNull = (value) => (value === '' ? null : Number(value));

/** Settings for one registration form field. */
export default function FieldEditor({ field, onChange }) {
  const set = (key, value) => onChange({ ...field, [key]: value });
  const setRule = (key, value) => onChange({ ...field, validation: { ...field.validation, [key]: numberOrNull(value) } });
  const rules = field.validation || {};
  const hasOptions = OPTION_TYPES.includes(field.type);
  const isTextLike = ['text', 'textarea', 'email', 'phone', 'number'].includes(field.type);

  function changeType(type) {
    const next = { ...field, type, validation: {} };
    if (OPTION_TYPES.includes(type) && !field.options?.length) next.options = ['Option 1', 'Option 2'];
    onChange(next);
  }

  return (
    <div className="space-y-4">
      {field.locked && (
        <p className="flex items-center gap-2 rounded-md bg-gray-100 px-3 py-2 text-xs text-gray-600">
          <Lock className="h-3.5 w-3.5" /> This field is always required (needed for the confirmation email). You can rename it.
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <TextInput label="Label" value={field.label} onChange={(e) => set('label', e.target.value)} />
        <SelectInput
          label="Type"
          value={field.type}
          disabled={field.locked || field.fieldId === 'phone'}
          options={FIELD_TYPE_OPTIONS}
          onChange={(e) => changeType(e.target.value)}
        />
      </div>

      {isTextLike && (
        <TextInput label="Placeholder" value={field.placeholder || ''} onChange={(e) => set('placeholder', e.target.value)} />
      )}
      <TextInput label="Help text (optional)" value={field.helpText || ''} onChange={(e) => set('helpText', e.target.value)} />

      {hasOptions && (
        <TextArea
          label="Options (one per line)"
          rows={4}
          value={(field.options || []).join('\n')}
          onChange={(e) => set('options', e.target.value.split('\n'))}
        />
      )}

      {/* Custom validation rules (bonus) */}
      {(field.type === 'text' || field.type === 'textarea') && (
        <div className="grid grid-cols-2 gap-4">
          <TextInput label="Min length" type="number" min="0" value={rules.minLength ?? ''} onChange={(e) => setRule('minLength', e.target.value)} />
          <TextInput label="Max length" type="number" min="1" value={rules.maxLength ?? ''} onChange={(e) => setRule('maxLength', e.target.value)} />
        </div>
      )}
      {field.type === 'number' && (
        <div className="grid grid-cols-2 gap-4">
          <TextInput label="Minimum" type="number" value={rules.min ?? ''} onChange={(e) => setRule('min', e.target.value)} />
          <TextInput label="Maximum" type="number" value={rules.max ?? ''} onChange={(e) => setRule('max', e.target.value)} />
        </div>
      )}
      {field.type === 'file' && (
        <TextInput
          label="Max file size (MB, 1-5)"
          type="number"
          min="1"
          max="5"
          value={rules.maxFileSizeMB ?? ''}
          onChange={(e) => setRule('maxFileSizeMB', e.target.value)}
        />
      )}

      <Toggle checked={field.required} disabled={field.locked} onChange={(value) => set('required', value)} label="Required field" />
    </div>
  );
}
