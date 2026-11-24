import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { LogoMark } from './Logo.jsx'
import { SpinnerIcon } from './Icons.jsx'

export default function ProtectedRoute({ children, adminOnly = false }) {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div
        style={{
          height: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 16,
          background: 'var(--gradient-ink)',
          color: 'var(--teal-400)',
        }}
      >
        <LogoMark size={48} />
        <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'rgba(255,255,255,0.7)' }}>
          <SpinnerIcon size={16} /> Chargement…
        </span>
      </div>
    )
  }

  if (!user) return <Navigate to="/" replace />
  if (adminOnly && user.role !== 'admin') return <Navigate to="/" replace />
  return children
}
