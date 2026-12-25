import SchemaForm from '../fields/SchemaForm';
import { resolve } from '../forms';

/** Splits a long form into one card per `section` named in its field definitions. */
const SectionedForm = ({ fields, form, filter, after = {} }) => {
  const names = [...new Set(Object.values(fields).map((def) => def.section ?? ''))];
  const visible = names.filter((name) => Object.entries(fields).some(([key, def]) => (def.section ?? '') === name && (!filter || filter(key, def))));
  return visible.map((name) => (
    <section key={name} className="panel p-4 sm:p-5" aria-label={name || undefined}>
      {name && <h2 className="mb-4">{name}</h2>}
      <div className="grid gap-5">
        <SchemaForm
          fields={fields}
          values={form.values}
          onChange={(field, value) => form.setField(field, (current) => resolve(value, current))}
          filter={(key, def) => (def.section ?? '') === name && (!filter || filter(key, def))}
        />
      </div>
      {after[name]}
    </section>
  ));
};

export default SectionedForm;
