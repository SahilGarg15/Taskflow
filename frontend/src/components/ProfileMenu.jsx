import { useEffect, useRef, useState } from 'react';

function formatDate(value) {
  if (!value) return 'Not available';
  return new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date(value));
}

export default function ProfileMenu({ profile, onManageProfile }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    function handlePointerDown(event) {
      if (!containerRef.current?.contains(event.target)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    }

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div className="profile-menu" ref={containerRef}>
      <button
        className="profile-trigger"
        type="button"
        aria-expanded={open}
        aria-controls="profile-details"
        onClick={() => setOpen((visible) => !visible)}
      >
        <span className="avatar">{profile.name?.slice(0, 1).toUpperCase()}</span>
        <span className="user-copy">
          <strong>{profile.name}</strong>
          <span>{profile.email}</span>
        </span>
        <span className={open ? 'profile-caret open' : 'profile-caret'} aria-hidden="true">⌄</span>
      </button>

      {open && (
        <section className="profile-popover" id="profile-details" aria-label="Account profile">
          <div className="profile-popover-heading">
            <div className="avatar avatar-profile">{profile.name?.slice(0, 1).toUpperCase()}</div>
            <div>
              <p className="eyebrow">YOUR ACCOUNT</p>
              <h2>Profile details</h2>
            </div>
            <button
              className="icon-button icon-button-light"
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close profile details"
            >×</button>
          </div>
          <dl className="profile-details">
            <div>
              <dt>User ID</dt>
              <dd>{profile.id}</dd>
            </div>
            <div>
              <dt>Name</dt>
              <dd>{profile.name}</dd>
            </div>
            <div>
              <dt>Email address</dt>
              <dd>{profile.email}</dd>
            </div>
            <div>
              <dt>Account created</dt>
              <dd>{formatDate(profile.createdAt)}</dd>
            </div>
          </dl>
          <p className="profile-id-hint">Project owners can find your registered account by name or email to invite you.</p>
          <button
            className="button button-outline profile-settings-button"
            type="button"
            onClick={() => {
              setOpen(false);
              onManageProfile();
            }}
          >Profile & settings</button>
        </section>
      )}
    </div>
  );
}
