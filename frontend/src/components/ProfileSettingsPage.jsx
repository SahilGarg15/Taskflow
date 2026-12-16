import { useState } from 'react';
import { apiRequest } from '../api.js';

export default function ProfileSettingsPage({ profile, token, onProfileUpdated, onSignOut, onError }) {
  const [profileForm, setProfileForm] = useState({
    name: profile.name || '',
    email: profile.email || '',
  });
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [success, setSuccess] = useState('');
  const createdDate = profile.createdAt
    ? new Intl.DateTimeFormat(undefined, { dateStyle: 'long' }).format(new Date(profile.createdAt))
    : 'Not available';

  async function saveProfile(event) {
    event.preventDefault();
    setSavingProfile(true);
    setSuccess('');
    onError('');
    try {
      const updated = await apiRequest('/users/me', {
        token,
        method: 'PUT',
        body: JSON.stringify({
          name: profileForm.name.trim(),
          email: profileForm.email.trim(),
        }),
      });
      onProfileUpdated(updated);
      setProfileForm({ name: updated.name, email: updated.email });
      setSuccess('Your profile was updated.');
    } catch (error) {
      onError(error.message);
    } finally {
      setSavingProfile(false);
    }
  }

  async function changePassword(event) {
    event.preventDefault();
    setSuccess('');
    onError('');
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      onError('The new password and confirmation do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      await apiRequest('/users/me/password', {
        token,
        method: 'PATCH',
        body: JSON.stringify({
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword,
        }),
      });
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setSuccess('Your password was changed.');
    } catch (error) {
      onError(error.message);
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <div className="page-content settings-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">ACCOUNT</p>
          <h1>Profile & settings</h1>
          <p className="page-subtitle">Manage your account details and sign-in security.</p>
        </div>
      </div>

      {success && <div className="notice notice-success" role="status">{success}</div>}

      <section className="settings-card">
        <div className="settings-card-heading">
          <div className="avatar avatar-profile">{profile.name?.slice(0, 1).toUpperCase()}</div>
          <div><h2>Personal details</h2><p>Your profile is used to identify you to project teammates.</p></div>
        </div>
        <div className="settings-account-meta">
          <div><span>User ID</span><strong>{profile.id}</strong></div>
          <div><span>Member since</span><strong>{createdDate}</strong></div>
        </div>
        <form className="settings-form" onSubmit={saveProfile}>
          <label className="field">
            <span>Full name</span>
            <input
              value={profileForm.name}
              onChange={(event) => setProfileForm((form) => ({ ...form, name: event.target.value }))}
              minLength="2"
              maxLength="100"
              required
            />
          </label>
          <label className="field">
            <span>Email address</span>
            <input
              type="email"
              value={profileForm.email}
              onChange={(event) => setProfileForm((form) => ({ ...form, email: event.target.value }))}
              maxLength="254"
              required
            />
          </label>
          <button className="button button-primary button-small" disabled={savingProfile}>
            {savingProfile ? 'Saving…' : 'Save profile'}
          </button>
        </form>
      </section>

      <section className="settings-card">
        <div className="settings-card-heading">
          <span className="settings-security-icon">⌑</span>
          <div><h2>Password & security</h2><p>Choose a password with at least 8 characters, including a letter and a number.</p></div>
        </div>
        <form className="settings-form password-form" onSubmit={changePassword}>
          <label className="field">
            <span>Current password</span>
            <input
              type="password"
              autoComplete="current-password"
              value={passwordForm.currentPassword}
              onChange={(event) => setPasswordForm((form) => ({ ...form, currentPassword: event.target.value }))}
              required
            />
          </label>
          <label className="field">
            <span>New password</span>
            <input
              type="password"
              autoComplete="new-password"
              value={passwordForm.newPassword}
              onChange={(event) => setPasswordForm((form) => ({ ...form, newPassword: event.target.value }))}
              minLength="8"
              maxLength="72"
              required
            />
          </label>
          <label className="field">
            <span>Confirm new password</span>
            <input
              type="password"
              autoComplete="new-password"
              value={passwordForm.confirmPassword}
              onChange={(event) => setPasswordForm((form) => ({ ...form, confirmPassword: event.target.value }))}
              minLength="8"
              maxLength="72"
              required
            />
          </label>
          <button className="button button-outline button-small" disabled={savingPassword}>
            {savingPassword ? 'Changing…' : 'Change password'}
          </button>
        </form>
      </section>

      <section className="settings-signout">
        <div><h2>Finished for now?</h2><p>Sign out of this browser session.</p></div>
        <button className="button button-outline text-danger" onClick={onSignOut}>Sign out</button>
      </section>
    </div>
  );
}
