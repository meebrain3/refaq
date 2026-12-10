import { useNavigate } from 'react-router-dom'
import { clearToken, signInUrl, useSession } from '../lib/api'

export default function AuthLanding() {
  const { status, account, storage, error } = useSession()
  const navigate = useNavigate()

  return (
    <main className="screen">
      <div className="wrap">
        <div className="hero">
          <h1 className="brand">
            رِفق<span className="brand-dot">.</span>
          </h1>
          <p className="lead">حسابك في رِفق بيخلّي اللي بتكتبه عن طفلك محفوظ في مساحة خاصة بيك لوحدك.</p>
        </div>

        {status === 'loading' && <p className="hint">بنتأكد من الحساب…</p>}

        {status === 'signed-in' && (
          <div className="box auth-card">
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
                clearToken()
                navigate('/')
              }}
            >
              تسجيل الخروج
            </button>
          </div>
        )}

        {status === 'signed-out' && (
          <div className="box auth-card">
            <p className="hint">لسه مش مسجل دخول. التسجيل بجوجل، وبنجهز لك مساحة خاصة أول ما تدخل.</p>
            <a className="btn btn--wide" href={signInUrl}>
              تسجيل الدخول بجوجل
            </a>
          </div>
        )}

        {status === 'error' && (
          <div className="box auth-card">
            <p className="hint hint--error">مش قادر أتأكد من الحساب: {error}</p>
            <a className="btn btn--wide" href={signInUrl}>
              تسجيل الدخول من جديد
            </a>
          </div>
        )}
      </div>
    </main>
  )
}
