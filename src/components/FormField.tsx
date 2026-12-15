import { cloneElement, isValidElement, useId, type ReactElement, type ReactNode } from 'react';

interface Props { label: string; error?: string; hint?: string; required?: boolean; children: ReactElement<{ id?: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean }> | ReactNode }

/** A visible label on every input, with the hint and error linked to it (plan 6). */
export function FormField({ label, error, hint, required, children }: Props) {
  const id = useId(); const hintId = `${id}-hint`; const errId = `${id}-err`;
  const describedBy = [hint ? hintId : '', error ? errId : ''].filter(Boolean).join(' ') || undefined;
  return (
    <div className="mb-3">
      <label htmlFor={id} className="form-label fw-semibold">{label}{required && <span className="text-danger" aria-hidden="true"> *</span>}</label>
      {isValidElement(children) ? cloneElement(children as ReactElement<Record<string, unknown>>, { id, 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined }) : children}
      {hint && <div id={hintId} className="form-text">{hint}</div>}
      {error && <div id={errId} className="text-danger small mt-1" role="alert">{error}</div>}
    </div>
  );
}
