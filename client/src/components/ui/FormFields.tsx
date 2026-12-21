import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';

interface FieldWrapperProps {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}

/** Shared label + hint + error scaffolding for form controls. */
export function Field({
  label,
  htmlFor,
  error,
  hint,
  required,
  children,
  className = '',
}: FieldWrapperProps) {
  return (
    <div className={`field ${className}`.trim()}>
      <label className="field__label" htmlFor={htmlFor}>
        {label}
        {required && (
          <span className="required" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children}
      {hint && !error && <span className="field__hint">{hint}</span>}
      {error && (
        <span className="field__error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}

interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
}

export function TextInput({ label, error, hint, id, required, className, ...inputProps }: TextInputProps) {
  const inputId = id ?? inputProps.name ?? label.toLowerCase().replace(/\s+/g, '-');
  return (
    <Field label={label} htmlFor={inputId} error={error} hint={hint} required={required} className={className}>
      <input
        id={inputId}
        required={required}
        className={`input ${error ? 'input--invalid' : ''}`.trim()}
        aria-invalid={error ? true : undefined}
        {...inputProps}
      />
    </Field>
  );
}

interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  error?: string;
  hint?: string;
}

export function TextArea({ label, error, hint, id, required, className, ...textareaProps }: TextAreaProps) {
  const areaId = id ?? textareaProps.name ?? label.toLowerCase().replace(/\s+/g, '-');
  return (
    <Field label={label} htmlFor={areaId} error={error} hint={hint} required={required} className={className}>
      <textarea
        id={areaId}
        required={required}
        className={`textarea ${error ? 'textarea--invalid' : ''}`.trim()}
        aria-invalid={error ? true : undefined}
        {...textareaProps}
      />
    </Field>
  );
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  error?: string;
  hint?: string;
  options: Array<{ value: string; label: string }>;
}

export function Select({ label, error, hint, id, required, options, className, ...selectProps }: SelectProps) {
  const selectId = id ?? selectProps.name ?? label.toLowerCase().replace(/\s+/g, '-');
  return (
    <Field label={label} htmlFor={selectId} error={error} hint={hint} required={required} className={className}>
      <select
        id={selectId}
        required={required}
        className={`select ${error ? 'select--invalid' : ''}`.trim()}
        aria-invalid={error ? true : undefined}
        {...selectProps}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </Field>
  );
}
