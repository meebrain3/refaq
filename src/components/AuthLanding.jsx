import { useNavigate } from 'react-router-dom'
import { signOut, useSession } from '../lib/api'
import SignIn from './SignIn.jsx'

export default function AuthLanding() {
  const { status, account, storage, error } = useSession()
  const navigate = useNavigate()

  if (status === 'signed-out' || status === 'error') {
    return <SignIn error={status === 'error' ? error : null} />
  }

  return (
    <main className="screen">
      <div className="wrap">
        <div className="hero">
          <h1 className="brand">
            براعم<span className="brand-dot">.</span>
          </h1>
          <p className="lead">حسابك في براعم بيخلّي اللي بتكتبه عن طفلك محفوظ في مساحة خاصة بيك لوحدك.</p>
        </div>

        {status === 'loading' && <p className="hint">بنتأكد من الحساب…</p>}

        {status === 'signed-in' && (
          <div className="auth-panel">
            {account.picture && <img className="auth-avatar" src={account.picture} alt="" />}
            <p className="auth-name">{account.name || account.email}</p>
            <p className="hint">{account.email}</p>
            <p className="hint hint--soft">
              مساحة خاصة على السيرفر: {account.neon_schema}
              {storage ? ` · ${storage.children} طفل · ${storage.records} ملاحظة` : ''}
            </p>
            <button className="btn btn--wide" onClick={() => navigate('/')}>
              يلا نبدأ
            </button>
            <button
              className="btn btn--ghost btn--wide"
              onClick={() => {
                signOut()
                navigate('/auth')
              }}
            >
              تسجيل الخروج
            </button>
          </div>
        )}
      </div>
    </main>
  )
}
