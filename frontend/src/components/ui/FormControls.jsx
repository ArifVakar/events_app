import { cn } from '../../lib/utils';

/** Label + input + error/hint text. Every form in the app uses this. */
export function Field({ label, htmlFor, error, hint, required, className, children }) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={htmlFor} className="label">
          {label}
          {required && <span className="text-red-500"> *</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="mt-1 text-xs text-red-600">{error}</p>
      ) : (
        hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>
      )}
    </div>
  );
}

export function TextInput({ label, error, hint, required, className, id, ...props }) {
  const inputId = id || props.name;
  return (
    <Field label={label} htmlFor={inputId} error={error} hint={hint} required={required} className={className}>
      <input id={inputId} className={cn('input', error && 'input-error')} aria-invalid={Boolean(error)} {...props} />
    </Field>
  );
}

export function TextArea({ label, error, hint, required, className, id, rows = 4, ...props }) {
  const inputId = id || props.name;
  return (
    <Field label={label} htmlFor={inputId} error={error} hint={hint} required={required} className={className}>
      <textarea
        id={inputId}
        rows={rows}
        className={cn('input', error && 'input-error')}
        aria-invalid={Boolean(error)}
        {...props}
      />
    </Field>
  );
}

export function SelectInput({ label, error, hint, required, className, id, options, placeholder, ...props }) {
  const inputId = id || props.name;
  return (
    <Field label={label} htmlFor={inputId} error={error} hint={hint} required={required} className={className}>
      <select id={inputId} className={cn('input', error && 'input-error')} aria-invalid={Boolean(error)} {...props}>
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((option) => {
          const value = typeof option === 'string' ? option : option.value;
          const text = typeof option === 'string' ? option : option.label;
          return (
            <option key={value} value={value}>
              {text}
            </option>
          );
        })}
      </select>
    </Field>
  );
}

export function Toggle({ checked, onChange, label, disabled }) {
  return (
    <label className={cn('inline-flex items-center gap-2 text-sm', disabled ? 'opacity-60' : 'cursor-pointer')}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative h-5 w-9 rounded-full transition',
          checked ? 'bg-indigo-600' : 'bg-gray-300',
          disabled && 'cursor-not-allowed'
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all',
            checked ? 'left-[18px]' : 'left-0.5'
          )}
        />
      </button>
      {label}
    </label>
  );
}
