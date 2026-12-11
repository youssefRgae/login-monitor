import { Pencil } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { AdminAvatar, AdminBadge } from './DashboardParts.jsx'

function ProfileForm({ profile, onSave, onCancel }) {
  const nameField = useRef(null)
  const [saveError, setSaveError] = useState(false)

  useEffect(() => {
    nameField.current?.focus()
  }, [])

  function submit(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const displayName = fields.get('displayName').trim()

    if (!displayName) {
      nameField.current.setCustomValidity('Enter a display name.')
      nameField.current.reportValidity()
      return
    }

    try {
      onSave({ displayName, email: fields.get('email').trim() })
    } catch {
      setSaveError(true)
    }
  }

  return (
    <form className="dash-settings-form" onSubmit={submit} aria-label="Edit administrator profile">
      <div className="dash-settings-fields">
        <label>
          Display name
          <input ref={nameField} name="displayName" className="dash-field" dir="auto" defaultValue={profile.displayName} autoComplete="name" required maxLength={64} onInput={(event) => event.currentTarget.setCustomValidity('')} />
        </label>
        <label>
          Email address <span className="dash-optional">(optional)</span>
          <input name="email" className="dash-field" type="email" defaultValue={profile.email} autoComplete="email" maxLength={254} />
        </label>
      </div>
      {saveError && <p className="dash-settings-error" role="alert">Couldn’t save the profile. Check that browser storage is enabled and try again.</p>}
      <div className="dash-settings-actions">
        <p>Profile details are saved in this browser.</p>
        <div>
          <button type="button" className="dash-button" onClick={onCancel}>Cancel</button>
          <button type="submit" className="dash-button dash-button-primary">Save profile</button>
        </div>
      </div>
    </form>
  )
}

export function AdminProfile({ profile, editing, setEditing, onSave }) {
  const editButton = useRef(null)
  const previousEditing = useRef(editing)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (previousEditing.current && !editing) editButton.current?.focus()
    previousEditing.current = editing
  }, [editing])

  function save(details) {
    onSave(details)
    setSaved(true)
    setEditing(false)
  }

  return (
    <section className="dash-panel dash-admin-panel" aria-labelledby="admin-profile-heading">
      <div className="dash-admin-header">
        <AdminAvatar name={profile.displayName} />
        <div className="dash-admin-identity">
          <h2 id="admin-profile-heading" className="dash-section-title" dir="auto">{profile.displayName}</h2>
          <AdminBadge />
          {profile.email && <p className="dash-admin-email">{profile.email}</p>}
        </div>
        {!editing && (
          <button ref={editButton} type="button" className="dash-button" onClick={() => { setSaved(false); setEditing(true) }}>
            <Pencil size={15} aria-hidden="true" /> Edit profile
          </button>
        )}
      </div>
      <span role="status" className="sr-only">{saved && !editing ? 'Profile saved.' : ''}</span>
      {editing && <ProfileForm profile={profile} onSave={save} onCancel={() => { setSaved(false); setEditing(false) }} />}
    </section>
  )
}
