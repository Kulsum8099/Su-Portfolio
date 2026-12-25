import { use } from 'react';
import Icon from '../../components/Icon';
import { fieldId, FormContext, useFieldError } from '../forms';
import { describe } from './describe';

export const FieldMessage = ({ id, error, hint }) => (
  <>
    {hint && <p id={`${id}-hint`} className="mt-1 text-sm text-mute">{hint}</p>}
    {error && (
      <p id={`${id}-error`} className="mt-1 flex items-start gap-1.5 text-sm font-semibold text-danger">
        <Icon name="close" className="mt-0.5" /> {error}
      </p>
    )}
  </>
);

/**
 * Label, hint and error around one input. `children` receives
 * { id, error, props } and `change`, which also clears the error.
 */
export const Field = ({ path, def, onChange, extra, counter, children }) => {
  const id = fieldId(path);
  const error = useFieldError(path);
  const { clearErrors } = use(FormContext);
  const change = (value) => {
    if (error) clearErrors(path);
    onChange(value);
  };
  return (
    <div>
      <div className="mb-1 flex items-end justify-between gap-3">
        <label htmlFor={id} className="font-semibold">
          {def.label}
          {def.required && <span className="text-danger" title="Required"> *</span>}
        </label>
        {extra}
        {counter && <span className={`shrink-0 text-sm tabular-nums ${counter.length > counter.max ? 'font-semibold text-danger' : 'text-mute'}`}>{counter.length}/{counter.max}</span>}
      </div>
      {children({ id, error, change, props: { id, required: undefined, ...describe(id, error, def.hint) } })}
      <FieldMessage id={id} error={error} hint={def.hint} />
    </div>
  );
};

/** A titled frame for fields made of several inputs. */
export const FieldGroup = ({ path, def, extra, children, plain = false }) => {
  const id = fieldId(path);
  const error = useFieldError(path);
  return (
    <fieldset id={id} data-path={path} tabIndex={-1} aria-describedby={describe(id, error, def.hint)['aria-describedby']} className={`min-w-0 ${plain ? '' : 'rounded-xl border border-line p-3 sm:p-4'}`}>
      <legend className={`font-semibold ${plain ? 'mb-1' : 'px-1'}`}>
        {def.label}
        {def.required && <span className="text-danger" title="Required"> *</span>}
      </legend>
      {extra}
      {children}
      <FieldMessage id={id} error={error} hint={def.hint} />
    </fieldset>
  );
};
