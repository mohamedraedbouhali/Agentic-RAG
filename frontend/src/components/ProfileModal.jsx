import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../context/AuthContext.jsx'
import { api } from '../services/api.js'
import Avatar from './Avatar.jsx'
import { AlertIcon, CameraIcon, CheckIcon, CloseIcon, SpinnerIcon } from './Icons.jsx'
import m from './Modal.module.css'

// Center-crop an uploaded image to a 200×200 JPEG data URL (kept small for MongoDB).
function resizeImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = reject
    reader.onload = (e) => {
      const img = new Image()
      img.onerror = reject
      img.onload = () => {
        const canvas = document.createElement('canvas')
        canvas.width = 200
        canvas.height = 200
        const side = Math.min(img.width, img.height)
        canvas
          .getContext('2d')
          .drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 200, 200)
        resolve(canvas.toDataURL('image/jpeg', 0.75))
      }
      img.src = e.target.result
    }
    reader.readAsDataURL(file)
  })
}

export function useEscape(onClose) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
}

export default function ProfileModal({ onClose }) {
  const { user, updateUser } = useAuth()
  const fileRef = useRef(null)
  const [form, setForm] = useState({ first_name: user?.first_name || '', last_name: user?.last_name || '' })
  const [avatar, setAvatar] = useState(user?.avatar || null)
  const [newAvatar, setNewAvatar] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  useEscape(onClose)

  async function onPick(e) {
    const file = e.target.files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Veuillez sélectionner une image.')
      return
    }
    try {
      const url = await resizeImage(file)
      setAvatar(url)
      setNewAvatar(url)
      setError('')
    } catch {
      setError("Impossible de lire cette image.")
    }
  }

  async function onSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      const updated = await api.updateMe({
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        ...(newAvatar ? { avatar: newAvatar } : {}),
      })
      updateUser(updated)
      setDone(true)
      setTimeout(onClose, 900)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className={m.backdrop} onClick={onClose}>
      <div className={m.modal} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="profile-title">
        <div className={m.header}>
          <h3 id="profile-title">Mon profil</h3>
          <button className={m.closeBtn} onClick={onClose} aria-label="Fermer">
            <CloseIcon size={16} />
          </button>
        </div>

        <form className={m.body} onSubmit={onSubmit}>
          <div className={m.avatarSection}>
            <button type="button" className={m.avatarPicker} onClick={() => fileRef.current?.click()} aria-label="Changer la photo">
              <Avatar user={{ ...user, ...form, avatar }} size={84} />
              <span className={m.avatarOverlay}>
                <CameraIcon size={20} />
              </span>
            </button>
            <p className={m.hint}>Cliquer pour changer la photo</p>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={onPick} />
          </div>

          <div className={m.row}>
            <div className={m.field}>
              <label className={m.label} htmlFor="pf-first">Prénom</label>
              <input
                id="pf-first"
                className={m.input}
                value={form.first_name}
                onChange={(e) => setForm((f) => ({ ...f, first_name: e.target.value }))}
                placeholder="Prénom"
                required
              />
            </div>
            <div className={m.field}>
              <label className={m.label} htmlFor="pf-last">Nom</label>
              <input
                id="pf-last"
                className={m.input}
                value={form.last_name}
                onChange={(e) => setForm((f) => ({ ...f, last_name: e.target.value }))}
                placeholder="Nom"
                required
              />
            </div>
          </div>

          <div className={m.field}>
            <span className={m.label}>Email</span>
            <input className={m.input} value={user?.email || ''} disabled />
          </div>

          {error && (
            <div className={m.error}>
              <AlertIcon size={15} /> {error}
            </div>
          )}
          {done && (
            <div className={m.success}>
              <CheckIcon size={15} /> Profil mis à jour !
            </div>
          )}

          <div className={m.actions}>
            <button type="button" className={m.btnGhost} onClick={onClose}>
              Annuler
            </button>
            <button type="submit" className={m.btnPrimary} disabled={saving || done}>
              {saving ? <SpinnerIcon size={16} /> : 'Enregistrer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
