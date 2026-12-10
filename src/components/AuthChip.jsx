import { useNavigate } from 'react-router-dom'
import { signOut, useSession } from '../lib/api'

export default function AuthChip() {
  const { status, account } = useSession()
  const navigate = useNavigate()

  if (status !== 'signed-in') return null

  return (
    <p className="auth-chip">
      مسجل الدخول باسم {account.name || account.email}
      <button
        className="auth-chip-btn"
        onClick={() => {
          signOut()
          navigate('/auth')
        }}
      >
        تسجيل الخروج
      </button>
    </p>
  )
}
