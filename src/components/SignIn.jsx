import { signInUrl } from '../lib/api'

export default function SignIn({ error }) {
  return (
    <main className="screen">
      <div className="wrap">
        <div className="hero">
          <h1 className="brand">
            براعم<span className="brand-dot">.</span>
          </h1>
          <p className="lead">
            دليل بسيط للأهل: اختار عمر طفلك، والموقف اللي بتمر بيه، وخد خطة عملية بهدوء.
          </p>
        </div>

        <div className="auth-panel">
          <p className="hint">
            سجّل الدخول بجوجل عشان تبدأ، وكل اللي بتكتبه عن طفلك بيتحفظ في مساحة خاصة بيك لوحدك.
          </p>
          {error && <p className="hint hint--error">مش قادر أتأكد من الحساب: {error}</p>}
          <a className="btn btn--wide" href={signInUrl}>
            تسجيل الدخول بجوجل
          </a>
          <a className="hint" href="#/privacy">
            سياسة الخصوصية
          </a>
        </div>
      </div>
    </main>
  )
}
