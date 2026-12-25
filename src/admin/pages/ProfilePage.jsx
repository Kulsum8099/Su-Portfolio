import { useMemo } from 'react';
import { PROFILE_FIELDS } from '../../../shared/cms/collections';
import { SECTIONS } from '../../../shared/cms/sections';
import { normalizeProfileInput, validateProfile } from '../../../shared/normalize';
import { adminApi } from '../api';
import EditorShell from '../editor/EditorShell';
import { placeShowing } from '../editor/previewPath';
import SectionedForm from '../editor/SectionedForm';
import { useEditor } from '../editor/useEditor';

const valuesOf = (profile) => Object.fromEntries(Object.keys(PROFILE_FIELDS).map((name) => [name, profile[name]]));

const ProfilePage = () => {
  const editor = useEditor({
    load: async () => {
      const [profile, site] = await Promise.all([adminApi.profile(), adminApi.site()]);
      return { doc: { ...profile, place: placeShowing(site, 'profile', SECTIONS) }, values: valuesOf(profile) };
    },
    clean: normalizeProfileInput,
    validate: validateProfile,
    save: async (values, { doc, revision }) => {
      const profile = await adminApi.saveProfile({ ...values, revision });
      return { doc: { ...profile, place: doc.place }, values: valuesOf(profile), message: 'Profile saved.' };
    },
  });
  const { doc, form } = editor;
  const patch = useMemo(() => (form.values ? { profile: form.values } : {}), [form.values]);
  return (
    <EditorShell
      editor={editor}
      title="Profile"
      description="Your details, résumé, skills and tools. Every section that shows them uses what you enter here."
      nameOf={(path) => PROFILE_FIELDS[path.split('.')[0]]?.label}
      preview={doc && { path: doc.place.path, patch }}
      versions={doc?.id ? { kind: 'profile', id: doc.id, apply: (data) => form.setValues(valuesOf(data)) } : null}
    >
      {form.values && <SectionedForm fields={PROFILE_FIELDS} form={form} />}
    </EditorShell>
  );
};

export default ProfilePage;
