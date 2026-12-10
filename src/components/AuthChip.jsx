import { Link } from 'react-router-dom'
import { signInUrl, useSession } from '../lib/api'

export default function AuthChip() {
  const { status, account } = useSession()

  if (status === 'loading') return null

  if (status === 'signed-in') {
    return (
      <p className="auth-chip">
        <Link to="/auth">مسجل الدخول باسم {account.name || account.email}</Link>
      </p>
    )
  }

  return (
    <p className="auth-chip">
      <a href={signInUrl}>تسجيل الدخول بجوجل</a>
    </p>
  )
}
