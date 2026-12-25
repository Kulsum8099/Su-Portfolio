import { use, useRef, useState } from 'react';
import { emptyValues } from '../../../shared/cms/fields';
import { plainText } from '../../../shared/cms/richtext';
import Icon from '../../components/Icon';
import { imageAt } from '../../lib/images';
import { useToast } from '../context';
import { fieldId, FormContext, keyOf, resolve, sameRow, useErrorCount, useFieldError, useReveal } from '../forms';
import Menu from '../ui/Menu';
import Sortable from '../ui/Sortable';
import { moveItem, plural } from '../ui/format';
import SchemaForm from './SchemaForm';
import { describe } from './describe';
import { FieldGroup, FieldMessage } from './shell';

const singular = (label) => label.toLowerCase().replace(/ies$/, 'y').replace(/s$/, '');

const ListRow = ({ def, path, index, entry, handle, onText, onRemove, onEnter }) => {
  const rowPath = `${path}.${index}`;
  const id = fieldId(rowPath);
  const error = useFieldError(rowPath);
  return (
    <div>
      <div className="flex items-center gap-0.5">
        {handle}
        <input
          id={id}
          className="input min-w-0 flex-1"
          value={entry}
          aria-label={`${def.label}, ${index + 1}`}
          {...describe(id, error)}
          onChange={(event) => onText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter') return;
            event.preventDefault();
            onEnter();
          }}
        />
        <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={onRemove} aria-label={`Remove ${entry || `entry ${index + 1}`}`}>
          <Icon name="close" />
        </button>
      </div>
      <FieldMessage id={id} error={error} />
    </div>
  );
};

/** A list of short texts. Enter adds the next one. */
export const ListField = ({ def, path, value, onChange }) => {
  const { clearErrors } = use(FormContext);
  // Texts have no identity, so keys are kept beside them.
  const seed = useRef(0);
  const [keys, setKeys] = useState([]);
  if (keys.length !== value.length) {
    setKeys(value.map((entry, index) => keys[index] ?? `${path}-${index}-${value.length}`));
  }
  const max = def.maxItems ?? 30;
  const change = (nextValue, nextKeys) => {
    clearErrors(path);
    setKeys(nextKeys);
    onChange(nextValue);
  };
  const add = (at = value.length) => {
    if (value.length >= max) return;
    seed.current += 1;
    change([...value.slice(0, at), '', ...value.slice(at)], [...keys.slice(0, at), `new-${seed.current}`, ...keys.slice(at)]);
    setTimeout(() => document.getElementById(fieldId(`${path}.${at}`))?.focus(), 0);
  };
  return (
    <FieldGroup path={path} def={def}>
      {value.length > 0 && (
        <Sortable
          items={value}
          getKey={(entry, index) => keys[index] ?? index}
          itemLabel={(entry, index) => entry || `entry ${index + 1}`}
          onMove={(from, to) => change(moveItem(value, from, to), moveItem(keys, from, to))}
          className="mb-2 grid gap-1.5"
        >
          {(entry, index, handle) => (
            <ListRow
              def={def}
              path={path}
              index={index}
              entry={entry}
              handle={handle}
              onText={(text) => {
                clearErrors(`${path}.${index}`);
                onChange((list) => list.map((item, position) => (position === index ? text : item)));
              }}
              onRemove={() => change(value.filter((_, position) => position !== index), keys.filter((_, position) => position !== index))}
              onEnter={() => add(index + 1)}
            />
          )}
        </Sortable>
      )}
      <button type="button" className="btn btn-secondary btn-sm" onClick={() => add()} disabled={value.length >= max}>
        <Icon name="plus" /> Add {singular(def.label)}
      </button>
      {value.length >= max && <span className="ml-2 text-sm text-mute">{max} at most</span>}
    </FieldGroup>
  );
};

const firstImage = (def, row) => {
  const name = Object.keys(def.of).find((key) => def.of[key].type === 'image');
  if (name) return row[name]?.url ? row[name] : null;
  const nested = Object.keys(def.of).find((key) => def.of[key].type === 'items' && def.of[key].of.image);
  return nested && row[nested]?.[0]?.image.url ? row[nested][0].image : null;
};
const titleOf = (def, row) => {
  const named = def.titleField && plainText(row[def.titleField]);
  if (named) return named;
  const image = firstImage(def, row);
  return image?.alt || Object.values(row).find((value) => Array.isArray(value) && typeof value[0] === 'string')?.join(', ') || '';
};

const ItemRow = ({ def, path, row, index, count, handle, open, onOpen, onRow, onMove, onRemove, onDuplicate }) => {
  const errors = useErrorCount(path);
  useReveal(path, () => onOpen(true));
  const title = titleOf(def, row) || `Untitled ${def.itemName}`;
  const image = firstImage(def, row);
  const icon = def.of.icon && row.icon;
  return (
    <div data-path={path} className={`rounded-xl border bg-white ${errors ? 'border-danger' : 'border-line'}`}>
      <div className="flex items-center gap-0.5 p-1">
        {handle}
        <button
          type="button"
          className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 rounded-lg px-1.5 text-left hover:bg-canvas"
          aria-expanded={open}
          onClick={() => onOpen(!open)}
        >
          {image && <img src={imageAt(image, 96)} alt="" className="size-9 shrink-0 rounded-md bg-canvas-deep object-cover" />}
          {icon && <Icon name={row.icon} />}
          <span className={`min-w-0 flex-1 truncate font-medium ${row.hidden ? 'text-mute line-through' : ''}`}>{title}</span>
          {row.hidden && <span className="badge">Hidden</span>}
          {errors > 0 && <span className="badge bg-pink">{plural(errors, 'problem')}</span>}
          <Icon name="chevron-right" className={`transition-transform ${open ? 'rotate-90' : ''}`} />
        </button>
        <Menu
          label={`Actions for ${title}`}
          items={[
            { label: 'Move up', icon: 'arrow-down', iconClass: 'rotate-180', disabled: index === 0, onSelect: () => onMove(index, index - 1) },
            { label: 'Move down', icon: 'arrow-down', disabled: index === count - 1, onSelect: () => onMove(index, index + 1) },
            { label: row.hidden ? 'Show' : 'Hide', icon: 'eye', onSelect: () => onRow((current) => ({ ...current, hidden: current.hidden ? undefined : true })) },
            { label: 'Duplicate', icon: 'copy', onSelect: onDuplicate },
            { label: 'Delete', icon: 'close', danger: true, onSelect: onRemove },
          ]}
        />
      </div>
      {open && (
        <div className="grid gap-4 border-t border-line p-3 sm:p-4">
          <SchemaForm fields={def.of} values={row} path={path} onChange={(name, value) => onRow((current) => ({ ...current, [name]: resolve(value, current[name]) }))} />
        </div>
      )}
    </div>
  );
};

/** Rows with their own small form: buttons, steps, jobs, images… */
export const ItemsField = ({ def, path, value, onChange }) => {
  const notify = useToast();
  const { clearErrors } = use(FormContext);
  const [openKey, setOpenKey] = useState(null);
  const change = (update) => {
    clearErrors(path);
    onChange(update);
  };
  const insert = (at, row) => {
    change((rows) => [...rows.slice(0, at), row, ...rows.slice(at)]);
    setOpenKey(keyOf(row));
  };
  const remove = (row, index) => {
    change((rows) => rows.filter((item) => keyOf(item) !== keyOf(row)));
    notify(`Deleted “${titleOf(def, row) || def.itemName}”.`, {
      tone: 'info',
      action: { label: 'Undo', onClick: () => change((rows) => [...rows.slice(0, index), row, ...rows.slice(index)]) },
    });
  };
  const move = (from, to) => change((rows) => moveItem(rows, from, to));
  const full = value.length >= def.maxItems;
  return (
    <FieldGroup path={path} def={def}>
      {value.length > 0 && (
        <Sortable items={value} getKey={keyOf} itemLabel={(row) => titleOf(def, row) || def.itemName} onMove={move} className="mb-2 grid gap-1.5">
          {(row, index, handle) => {
            const key = keyOf(row);
            return (
              <ItemRow
                def={def}
                path={`${path}.${index}`}
                row={row}
                index={index}
                count={value.length}
                handle={handle}
                open={openKey === key}
                onOpen={(open) => setOpenKey(open ? key : null)}
                onRow={(update) => onChange((rows) => rows.map((item) => (keyOf(item) === key ? sameRow(item, update(item)) : item)))}
                onMove={move}
                onRemove={() => remove(row, index)}
                onDuplicate={() => insert(index + 1, structuredClone(row))}
              />
            );
          }}
        </Sortable>
      )}
      <button type="button" className="btn btn-secondary btn-sm" onClick={() => insert(value.length, emptyValues(def.of))} disabled={full}>
        <Icon name="plus" /> Add {def.itemName}
      </button>
      {full && <span className="ml-2 text-sm text-mute">{def.maxItems} at most</span>}
    </FieldGroup>
  );
};

export const GroupField = ({ def, path, value, onChange }) => (
  <FieldGroup path={path} def={def}>
    <div className="grid gap-4">
      <SchemaForm fields={def.of} values={value} path={path} onChange={(name, next) => onChange((current) => ({ ...current, [name]: resolve(next, current[name]) }))} />
    </div>
  </FieldGroup>
);
