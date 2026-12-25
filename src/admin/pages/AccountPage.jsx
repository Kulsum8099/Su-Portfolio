import { useState } from 'react';
import { PASSWORD_MIN_LENGTH, passwordProblem } from '../../../shared/content';
import { adminApi } from '../api';
import { useAuth, useToast } from '../context';
import { Field } from '../fields/shell';
import { FormContext, useFormErrors } from '../forms';
import { PageHeader } from '../ui/basics';

const EMPTY = { currentPassword: '', newPassword: '', confirmPassword: '' };
const FIELDS = [
  ['currentPassword', 'Current password', 'current-password'],
  ['newPassword', 'New password', 'new-password'],
  ['confirmPassword', 'Repeat the new password', 'new-password'],
];

const AccountPage = () => {
  const { admin, logout } = useAuth();
  const notify = useToast();
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const { setErrors, show, context } = useFormErrors();

  const fail = (problems) => {
    setErrors(problems);
    show(Object.keys(problems)[0]);
  };
  const handleSubmit = async (event) => {
    event.preventDefault();
    const problems = {};
    const weakness = passwordProblem(form.newPassword, admin?.email);
    if (!form.currentPassword) problems.currentPassword = 'Enter your current password.';
    if (weakness) problems.newPassword = weakness;
    if (form.confirmPassword !== form.newPassword) problems.confirmPassword = 'The passwords don’t match.';
    if (Object.keys(problems).length > 0) return fail(problems);

    setSaving(true);
    try {
      await adminApi.changePassword(form.currentPassword, form.newPassword);
      setForm(EMPTY);
      setErrors({});
      notify('Password changed. Other devices were signed out.');
    } catch (error) {
      if (Object.keys(error.fields ?? {}).length) fail(error.fields);
      notify(error.message, { tone: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormContext value={context}>
      <PageHeader title="Account" description={`Signed in as ${admin?.email}.`} />
      <div className="grid max-w-2xl gap-5">
        <section className="panel p-4 sm:p-6">
          <h2>Change password</h2>
          <p className="mt-1 text-soft">Use at least {PASSWORD_MIN_LENGTH} characters. A few unrelated words work well.</p>
          <form onSubmit={handleSubmit} noValidate className="mt-4 grid gap-4">
            {/* Lets password managers attach the new password to the right account. */}
            <input type="text" name="username" autoComplete="username" value={admin?.email ?? ''} readOnly hidden />
            {FIELDS.map(([name, label, autoComplete]) => (
              <Field key={name} path={name} def={{ label }} onChange={(value) => setForm((current) => ({ ...current, [name]: value }))}>
                {({ props, change }) => <input {...props} type="password" autoComplete={autoComplete} className="input" value={form[name]} onChange={(event) => change(event.target.value)} />}
              </Field>
            ))}
            <button type="submit" className="btn btn-primary justify-self-start" disabled={saving}>{saving ? 'Changing…' : 'Change password'}</button>
          </form>
        </section>
        <section className="panel flex flex-wrap items-center justify-between gap-3 p-4 sm:p-6">
          <div>
            <h2>Sign out</h2>
            <p className="mt-1 text-soft">Ends the session on this device.</p>
          </div>
          <button type="button" className="btn btn-secondary" onClick={logout}>Sign out</button>
        </section>
      </div>
    </FormContext>
  );
};

export default AccountPage;
