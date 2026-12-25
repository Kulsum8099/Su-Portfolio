import { isUsed } from '../../../shared/cms/fields';
import { ColorField, IconField, NumberField, RangeField, SelectField, ToggleField } from './choices';
import { LinkField, ProjectField, ProjectsField } from './links';
import { GroupField, ItemsField, ListField } from './lists';
import { FileField, ImageField } from './media';
import { RichTextField, TextareaField, TextField, VideoField } from './text';

/** One editor per field type in shared/cms/fields.js. */
const EDITORS = {
  text: TextField,
  textarea: TextareaField,
  richtext: RichTextField,
  number: NumberField,
  range: RangeField,
  toggle: ToggleField,
  select: SelectField,
  color: ColorField,
  icon: IconField,
  image: ImageField,
  file: FileField,
  link: LinkField,
  video: VideoField,
  list: ListField,
  items: ItemsField,
  group: GroupField,
  project: ProjectField,
  projects: ProjectsField,
};

/**
 * Draws a form from field definitions.
 * @param path     prefix of the error paths, e.g. "sections.2.data"
 * @param onChange (name, value or updater function)
 * @param variant  the chosen layout; fields it or the other choices leave unused are hidden
 * @param filter   (name, def) => boolean
 */
const SchemaForm = ({ fields, values, path = '', onChange, variant, filter }) =>
  Object.entries(fields)
    .filter(([name, def]) => isUsed(def, values, variant) && (!filter || filter(name, def)))
    .map(([name, def]) => {
      const Editor = EDITORS[def.type];
      return <Editor key={name} def={def} path={path ? `${path}.${name}` : name} value={values[name]} onChange={(value) => onChange(name, value)} />;
    });

export default SchemaForm;
