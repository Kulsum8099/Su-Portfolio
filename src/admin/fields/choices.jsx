import { use, useState } from 'react';
import { HEX_COLOR_PATTERN } from '../../../shared/content';
import { ICONS } from '../../../shared/cms/icons';
import Icon from '../../components/Icon';
import { fieldId, FormContext } from '../forms';
import { Segmented, Switch } from '../ui/basics';
import Dialog from '../ui/Dialog';
import { Field, FieldGroup } from './shell';
import { MediaPicker } from './media';

export const NumberField = ({ def, path, value, onChange }) => {
  const [text, setText] = useState(null); // what is typed, while it isn't a number yet
  return (
    <Field path={path} def={def} onChange={onChange}>
      {({ props, change }) => (
        <input
          {...props}
          type="number"
          inputMode="numeric"
          className="input max-w-40"
          min={def.min}
          max={def.max}
          step={def.step ?? 1}
          value={text ?? value}
          onChange={(event) => {
            const typed = event.target.value;
            setText(typed);
            if (typed !== '' && Number.isFinite(Number(typed))) change(Number(typed));
          }}
          onBlur={() => {
            setText(null);
            change(Math.min(def.max ?? Infinity, Math.max(def.min ?? -Infinity, value)));
          }}
        />
      )}
    </Field>
  );
};

export const RangeField = ({ def, path, value, onChange }) => (
  <Field path={path} def={def} onChange={onChange} extra={<output className="shrink-0 font-semibold" htmlFor={fieldId(path)}>{value}{def.unit && ` ${def.unit}`}</output>}>
    {({ props, change }) => (
      <input {...props} type="range" className="range" min={def.min} max={def.max} step={def.step} value={value} aria-valuetext={`${value}${def.unit ? ` ${def.unit}` : ''}`} onChange={(event) => change(Number(event.target.value))} />
    )}
  </Field>
);

export const ToggleField = ({ def, path, value, onChange }) => (
  <Switch id={fieldId(path)} checked={value} onChange={onChange} label={def.label} hint={def.hint} />
);

const SWATCHES = {
  white: '#ffffff', pink: '#FEDCDD', blue: '#BBDAFE', yellow: '#F3EA9A', lemon: '#E0FD72', green: '#C7F8D9', purple: '#E2DCFD', dark: '#252525',
};

const SwatchField = ({ def, path, value, onChange }) => (
  <FieldGroup path={path} def={def} plain>
    <div className="flex flex-wrap gap-1.5">
      {def.options.map((option) => (
        <label key={option.value} className="relative grid size-11 place-items-center" title={option.label}>
          <input type="radio" name={path} className="peer absolute inset-0 size-full cursor-pointer opacity-0" checked={value === option.value} onChange={() => onChange(option.value)} aria-label={option.label} />
          <span className="size-9 rounded-full border border-field ring-offset-2 ring-offset-white peer-checked:ring-2 peer-checked:ring-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-accent" style={{ background: SWATCHES[option.value] }} />
        </label>
      ))}
    </div>
  </FieldGroup>
);

export const SelectField = (props) => {
  const { def, path, value, onChange } = props;
  if (def.options.every((option) => option.value in SWATCHES)) return <SwatchField {...props} />;
  const short = def.options.length <= 4 && def.options.reduce((total, option) => total + option.label.length, 0) <= 34;
  if (short) {
    return (
      <div id={fieldId(path)} tabIndex={-1}>
        <Segmented name={path} legend={def.label} value={value} onChange={onChange} options={def.options} />
        {def.hint && <p className="mt-1 text-sm text-mute">{def.hint}</p>}
      </div>
    );
  }
  return (
    <Field path={path} def={def} onChange={onChange}>
      {({ props: input, change }) => (
        <select {...input} className="input" value={value} onChange={(event) => change(event.target.value)}>
          {def.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      )}
    </Field>
  );
};

export const ColorField = ({ def, path, value, onChange }) => (
  <Field path={path} def={def} onChange={onChange}>
    {({ props, change }) => (
      <div className="flex gap-2">
        <input
          type="color"
          aria-label={`Pick ${def.label.toLowerCase()}`}
          className="h-11 w-14 shrink-0 rounded-lg border border-field bg-white p-1"
          value={HEX_COLOR_PATTERN.test(value) ? value : '#ffffff'}
          onChange={(event) => change(event.target.value.toUpperCase())}
        />
        <input {...props} type="text" className="input max-w-36 uppercase" placeholder={def.default ?? 'None'} value={value} onChange={(event) => change(event.target.value.trim())} />
        {def.default && def.default !== value && (
          <button type="button" className="btn btn-ghost" onClick={() => change(def.default)}>Reset</button>
        )}
        {!def.default && value && (
          <button type="button" className="btn btn-ghost" onClick={() => change('')}>Clear</button>
        )}
      </div>
    )}
  </Field>
);

const GROUPS = ['General', 'Social', 'Tools'];

const IconChoices = ({ value, onPick }) => {
  const [query, setQuery] = useState('');
  const needle = query.trim().toLowerCase();
  const matches = Object.entries(ICONS).filter(([key, { label }]) => !needle || key.includes(needle) || label.toLowerCase().includes(needle));
  return (
    <>
      <input type="search" className="input" placeholder="Search icons" aria-label="Search icons" value={query} onChange={(event) => setQuery(event.target.value)} autoFocus />
      {matches.length === 0 && <p className="py-8 text-center text-soft">No icon matches “{query}”.</p>}
      {GROUPS.map((group) => {
        const icons = matches.filter(([, icon]) => icon.group === group);
        return icons.length > 0 && (
          <section key={group} className="mt-5">
            <h3>{group}</h3>
            <ul className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(3rem,1fr))] gap-1.5">
              {icons.map(([key, icon]) => (
                <li key={key}>
                  <button type="button" onClick={() => onPick(key)} aria-label={icon.label} title={icon.label} aria-pressed={value === key} className="grid aspect-square w-full place-items-center rounded-xl bg-canvas text-xl hover:bg-blue aria-pressed:bg-ink aria-pressed:text-white">
                    <Icon name={key} />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
};

export const IconField = ({ def, path, value, onChange }) => {
  const [open, setOpen] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const { clearErrors } = use(FormContext);
  const pick = (icon) => {
    clearErrors(path);
    onChange(icon);
    setOpen(false);
  };
  return (
    <Field path={path} def={def} onChange={onChange}>
      {({ props }) => (
        <div className="flex flex-wrap items-center gap-2">
          <button {...props} type="button" className="btn btn-secondary" onClick={() => setOpen(true)}>
            {value ? <Icon name={value} className="text-xl" /> : null}
            {value ? (ICONS[value]?.label ?? 'Own icon') : 'Choose an icon'}
          </button>
          {value && <button type="button" className="btn btn-ghost" onClick={() => pick('')}>Remove</button>}
          <Dialog
            open={open}
            onClose={() => setOpen(false)}
            title="Choose an icon"
            footer={
              <button type="button" className="btn btn-secondary" onClick={() => { setOpen(false); setLibraryOpen(true); }}>
                Use my own image instead
              </button>
            }
          >
            <IconChoices value={value} onPick={pick} />
          </Dialog>
          <MediaPicker kind="image" open={libraryOpen} onClose={() => setLibraryOpen(false)} onPick={(file) => pick(file.url)} />
        </div>
      )}
    </Field>
  );
};
