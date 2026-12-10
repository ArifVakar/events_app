import { cn } from '../../lib/utils';

const INPUT_TYPES = { text: 'text', email: 'email', phone: 'tel', number: 'number', date: 'date' };

/** Renders one field of the organizer's form based on its type. */
function FieldInput({ field, value, onChange, error, disabled }) {
  const id = `field-${field.fieldId}`;
  const className = cn('input', error && 'input-error');
  const common = { id, disabled, 'aria-invalid': Boolean(error), 'aria-describedby': error ? `${id}-error` : undefined };

  switch (field.type) {
    case 'textarea':
      return (
        <textarea
          {...common}
          rows={4}
          className={className}
          placeholder={field.placeholder}
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value)}
        />
      );
    case 'select':
      return (
        <select {...common} className={className} value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
          <option value="">Select...</option>
          {field.options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      );
    case 'radio':
      return (
        <div className="space-y-2" role="radiogroup" id={id}>
          {field.options.map((option) => (
            <label key={option} className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                name={id}
                disabled={disabled}
                checked={value === option}
                onChange={() => onChange(option)}
                className="h-4 w-4 accent-indigo-600"
              />
              {option}
            </label>
          ))}
        </div>
      );
    case 'checkbox': {
      const selected = Array.isArray(value) ? value : [];
      const toggle = (option) =>
        onChange(selected.includes(option) ? selected.filter((o) => o !== option) : [...selected, option]);
      return (
        <div className="space-y-2" id={id}>
          {field.options.map((option) => (
            <label key={option} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                disabled={disabled}
                checked={selected.includes(option)}
                onChange={() => toggle(option)}
                className="h-4 w-4 rounded accent-indigo-600"
              />
              {option}
            </label>
          ))}
        </div>
      );
    }
    case 'file':
      return (
        <div>
          <input
            {...common}
            type="file"
            accept=".pdf,.doc,.docx,image/png,image/jpeg,image/webp"
            className="block w-full text-sm text-gray-600 file:mr-3 file:rounded-md file:border-0 file:bg-gray-100 file:px-3 file:py-2 file:text-sm file:font-medium hover:file:bg-gray-200"
            onChange={(e) => onChange(e.target.files?.[0])}
          />
          <p className="mt-1 text-xs text-gray-500">
            PDF, Word or image, max {field.validation?.maxFileSizeMB || 5} MB
          </p>
        </div>
      );
    default:
      return (
        <input
          {...common}
          type={INPUT_TYPES[field.type] || 'text'}
          className={className}
          placeholder={field.placeholder}
          value={value ?? ''}
          min={field.validation?.min ?? undefined}
          max={field.validation?.max ?? undefined}
          onChange={(e) => onChange(e.target.value)}
        />
      );
  }
}

/**
 * The registration form, built from the organizer's field list.
 * Used on the public page, in the landing page preview and in the form builder preview.
 */
export default function DynamicForm({ fields, values, errors = {}, onChange, disabled }) {
  return (
    <div className="space-y-4">
      {fields.map((field) => (
        <div key={field.fieldId}>
          <label htmlFor={`field-${field.fieldId}`} className="label">
            {field.label}
            {field.required && <span className="text-red-500"> *</span>}
          </label>
          <FieldInput
            field={field}
            value={values[field.fieldId]}
            onChange={(value) => onChange(field.fieldId, value)}
            error={errors[field.fieldId]}
            disabled={disabled}
          />
          {field.helpText && !errors[field.fieldId] && <p className="mt-1 text-xs text-gray-500">{field.helpText}</p>}
          {errors[field.fieldId] && (
            <p id={`field-${field.fieldId}-error`} className="mt-1 text-xs text-red-600">
              {errors[field.fieldId]}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}
