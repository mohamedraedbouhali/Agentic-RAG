import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from '../services/api.js'
import AppShell from '../components/AppShell.jsx'
import Avatar from '../components/Avatar.jsx'
import { useEscape } from '../components/ProfileModal.jsx'
import { ROLES } from '../constants.js'
import {
  AlertIcon,
  BanIcon,
  CheckIcon,
  ChevronDownIcon,
  CloseIcon,
  EditIcon,
  PlusIcon,
  SearchIcon,
  SpinnerIcon,
  TrashIcon,
  UsersIcon,
} from '../components/Icons.jsx'
import m from '../components/Modal.module.css'
import s from './AdminDashboard.module.css'

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'approved', label: 'Approved' },
]

export default function AdminDashboard() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('all')
  const [search, setSearch] = useState('')
  const [editor, setEditor] = useState(null) // { user? }
  const [toDelete, setToDelete] = useState(null)
  const [busy, setBusy] = useState({})
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      setUsers(await api.getUsers())
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function run(key, action) {
    setBusy((b) => ({ ...b, [key]: true }))
    setError('')
    try {
      await action()
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy((b) => ({ ...b, [key]: false }))
    }
  }

  async function saveUser(id, payload) {
    if (id) await api.updateUser(id, payload)
    else await api.createUser(payload)
    await load()
  }

  const members = users.filter((u) => u.role !== 'admin')
  const pending = members.filter((u) => !u.is_approved).length
  const approved = members.filter((u) => u.is_approved).length

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase()
    return users
      .filter((u) => (tab === 'pending' ? !u.is_approved : tab === 'approved' ? u.is_approved : true))
      .filter(
        (u) =>
          !q ||
          `${u.first_name} ${u.last_name}`.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          (u.role_title || '').toLowerCase().includes(q),
      )
  }, [users, tab, search])

  const stats = [
    { label: 'Total users', value: members.length, tone: s.statTeal },
    { label: 'Pending approval', value: pending, tone: s.statCoral },
    { label: 'Approved', value: approved, tone: s.statGreen },
  ]

  const sidebar = (
    <>
      <nav className={s.nav}>
        <span className={s.navLabel}>Administration</span>
        <span className={`${s.navItem} ${s.navActive}`}>
          <UsersIcon size={16} /> User management
          {pending > 0 && <span className={s.navBadge}>{pending}</span>}
        </span>
      </nav>
      <div className={s.helpCard}>
        <p className={s.helpTitle}>Approval workflow</p>
        <p className={s.helpText}>
          New registrations stay <strong>pending</strong> until an administrator approves them. Revoked users can no
          longer sign in.
        </p>
      </div>
    </>
  )

  return (
    <AppShell
      sidebar={sidebar}
      title="User management"
      subtitle="Approve, edit and manage AgenDA accounts"
      logoutLabel="Sign out"
      roleFallback="Administrator"
      topbarRight={
        <button className={s.addBtn} onClick={() => setEditor({})}>
          <PlusIcon size={14} /> <span>Add user</span>
        </button>
      }
    >
      <div className={s.page}>
        <div className={s.stats}>
          {stats.map((st) => (
            <div key={st.label} className={`${s.statCard} ${st.tone}`}>
              <span className={s.statValue}>{st.value}</span>
              <span className={s.statLabel}>{st.label}</span>
            </div>
          ))}
        </div>

        {error && (
          <div className={s.errorBanner}>
            <AlertIcon size={16} /> <span>{error}</span>
            <button onClick={() => setError('')} aria-label="Dismiss">
              <CloseIcon size={14} />
            </button>
          </div>
        )}

        <div className={s.panel}>
          <div className={s.toolbar}>
            <div className={s.tabs}>
              {TABS.map((t) => (
                <button key={t.key} className={`${s.tab} ${tab === t.key ? s.tabActive : ''}`} onClick={() => setTab(t.key)}>
                  {t.label}
                  {t.key === 'pending' && pending > 0 && <span className={s.tabBadge}>{pending}</span>}
                </button>
              ))}
            </div>
            <label className={s.searchBox}>
              <SearchIcon size={14} />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, email, title…" />
            </label>
          </div>

          <div className={s.tableWrap}>
            {loading ? (
              <div className={s.tableState}>
                <SpinnerIcon size={16} /> Loading users…
              </div>
            ) : visible.length === 0 ? (
              <div className={s.tableState}>No users found.</div>
            ) : (
              <table className={s.table}>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Title</th>
                    <th>Status</th>
                    <th>Joined</th>
                    <th className={s.right}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((u) => (
                    <tr key={u.id}>
                      <td>
                        <div className={s.nameCell}>
                          <Avatar user={u} size={34} />
                          <div>
                            <p className={s.fullName}>
                              {u.first_name} {u.last_name}
                            </p>
                            {u.role === 'admin' && <span className={s.adminTag}>Admin</span>}
                          </div>
                        </div>
                      </td>
                      <td className={s.email}>{u.email}</td>
                      <td className={s.dim}>{u.role_title || '—'}</td>
                      <td>
                        <span className={`${s.status} ${u.is_approved ? s.statusOk : s.statusPending}`}>
                          <span className={s.statusDot} />
                          {u.is_approved ? 'Approved' : 'Pending'}
                        </span>
                      </td>
                      <td className={s.dim}>{new Date(u.created_at).toLocaleDateString('fr-FR')}</td>
                      <td>
                        <div className={s.actions}>
                          {u.role !== 'admin' &&
                            (u.is_approved ? (
                              <ActionBtn
                                title="Revoke access"
                                tone="danger"
                                loading={busy[u.id]}
                                onClick={() => run(u.id, () => api.revokeUser(u.id))}
                              >
                                <BanIcon size={14} />
                              </ActionBtn>
                            ) : (
                              <ActionBtn
                                title="Approve"
                                tone="success"
                                loading={busy[u.id]}
                                onClick={() => run(u.id, () => api.approveUser(u.id))}
                              >
                                <CheckIcon size={14} />
                              </ActionBtn>
                            ))}
                          <ActionBtn title="Edit" tone="primary" onClick={() => setEditor({ user: u })}>
                            <EditIcon size={14} />
                          </ActionBtn>
                          {u.role !== 'admin' && (
                            <ActionBtn title="Delete" tone="danger" loading={busy[`del_${u.id}`]} onClick={() => setToDelete(u)}>
                              <TrashIcon size={14} />
                            </ActionBtn>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {editor && <UserModal user={editor.user} onClose={() => setEditor(null)} onSave={saveUser} />}

      {toDelete && (
        <ConfirmDialog
          title="Delete user"
          message={
            <>
              Permanently delete <strong>{toDelete.email}</strong>? This cannot be undone.
            </>
          }
          confirmLabel="Delete"
          onCancel={() => setToDelete(null)}
          onConfirm={() => {
            const u = toDelete
            setToDelete(null)
            run(`del_${u.id}`, () => api.deleteUser(u.id))
          }}
        />
      )}
    </AppShell>
  )
}

/* ------------------------------------------------------------------ */

function ActionBtn({ title, tone, loading, onClick, children }) {
  return (
    <button className={`${s.actionBtn} ${s[`tone_${tone}`]}`} title={title} aria-label={title} onClick={onClick} disabled={loading}>
      {loading ? <SpinnerIcon size={13} /> : children}
    </button>
  )
}

function ConfirmDialog({ title, message, confirmLabel, onCancel, onConfirm }) {
  useEscape(onCancel)
  return (
    <div className={m.backdrop} onClick={onCancel}>
      <div className={`${m.modal} ${m.modalSm}`} onClick={(e) => e.stopPropagation()} role="alertdialog" aria-modal="true">
        <div className={m.header}>
          <h3>{title}</h3>
          <button className={m.closeBtn} onClick={onCancel} aria-label="Close">
            <CloseIcon size={16} />
          </button>
        </div>
        <div className={m.body}>
          <p className={m.message}>{message}</p>
          <div className={m.actions}>
            <button className={m.btnGhost} onClick={onCancel} autoFocus>
              Cancel
            </button>
            <button className={m.btnDanger} onClick={onConfirm}>
              {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function UserModal({ user, onClose, onSave }) {
  const isEdit = !!user
  const [form, setForm] = useState({
    first_name: user?.first_name || '',
    last_name: user?.last_name || '',
    email: user?.email || '',
    role_title: user?.role_title || '',
    password: '',
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEscape(onClose)

  const onChange = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }))
    setError('')
  }

  async function onSubmit(e) {
    e.preventDefault()
    if (!isEdit && !form.password) return setError('Password is required.')
    setSaving(true)
    setError('')
    try {
      const payload = { ...form }
      if (isEdit && !payload.password) delete payload.password
      await onSave(isEdit ? user.id : null, payload)
      onClose()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className={m.backdrop} onClick={onClose}>
      <div className={m.modal} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="um-title">
        <div className={m.header}>
          <h3 id="um-title">{isEdit ? 'Edit user' : 'Add new user'}</h3>
          <button className={m.closeBtn} onClick={onClose} aria-label="Close">
            <CloseIcon size={16} />
          </button>
        </div>
        <form className={m.body} onSubmit={onSubmit}>
          <div className={m.row}>
            <Input label="First name" name="first_name" value={form.first_name} onChange={onChange} placeholder="Jane" required />
            <Input label="Last name" name="last_name" value={form.last_name} onChange={onChange} placeholder="Doe" required />
          </div>
          <Input label="Email" name="email" type="email" value={form.email} onChange={onChange} placeholder="user@company.com" required />
          <div className={m.field}>
            <label className={m.label} htmlFor="um-role">Role / Title</label>
            <div className={m.selectWrap}>
              <select id="um-role" name="role_title" value={form.role_title} onChange={onChange} className={m.input}>
                <option value="">Select role…</option>
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
                {form.role_title && !ROLES.includes(form.role_title) && <option value={form.role_title}>{form.role_title}</option>}
              </select>
              <span className={m.selectChevron}>
                <ChevronDownIcon size={13} />
              </span>
            </div>
          </div>
          <Input
            label={isEdit ? 'New password (leave blank to keep)' : 'Password'}
            name="password"
            type="password"
            value={form.password}
            onChange={onChange}
            placeholder="••••••••"
            required={!isEdit}
          />

          {error && (
            <div className={m.error}>
              <AlertIcon size={15} /> {error}
            </div>
          )}

          <div className={m.actions}>
            <button type="button" className={m.btnGhost} onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className={m.btnPrimary} disabled={saving}>
              {saving ? <SpinnerIcon size={16} /> : isEdit ? 'Save changes' : 'Create user'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function Input({ label, name, ...rest }) {
  const id = `um-${name}`
  return (
    <div className={m.field}>
      <label className={m.label} htmlFor={id}>
        {label}
      </label>
      <input id={id} name={name} className={m.input} {...rest} />
    </div>
  )
}
