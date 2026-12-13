import { signInUrl } from '../lib/api'
import { useSiteContent } from '../lib/siteContent'

export default function SignIn({ error }) {
  const { content: pageContent } = useSiteContent('signin', {})
  return (
    <main className="screen">
      <div className="wrap">
        <div className="hero">
          <h1 className="brand">
            براعم<span className="brand-dot">.</span>
          </h1>
          <p className="lead">
            {pageContent.intro || 'دليل بسيط للأهل: اختار عمر طفلك، والموقف اللي بتمر بيه، وخد خطة عملية بهدوء.'}
          </p>
        </div>

        <div className="auth-panel">
          <p className="hint">
            {pageContent.prompt || 'سجّل الدخول بجوجل عشان تبدأ، وكل اللي بتكتبه عن طفلك بيتحفظ في مساحة خاصة بيك لوحدك.'}
          </p>
          {error && <p className="hint hint--error">مش قادر أتأكد من الحساب: {error}</p>}
          <a className="btn btn--wide" href={signInUrl}>
            {pageContent.buttonLabel || 'تسجيل الدخول بجوجل'}
          </a>
          <a className="hint" href="#/privacy">
            {pageContent.privacyLabel || 'سياسة الخصوصية'}
          </a>
        </div>
      </div>
    </main>
  )
}
