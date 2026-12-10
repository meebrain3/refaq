import { Link } from 'react-router-dom'

export default function Privacy() {
  return (
    <main className="screen">
      <div className="wrap">
        <div className="hero">
          <h1 className="brand">
            رِفق<span className="brand-dot">.</span>
          </h1>
          <p className="lead">سياسة الخصوصية · Privacy policy</p>
        </div>

        <div className="auth-panel">
          <h2 className="section-label">بالعربي</h2>
          <p className="body-text">
            رِفق تطبيق بيساعد الآباء والأمهات على فهم سلوك أطفالهم والرد عليه بهدوء. عشان التطبيق يشتغل، بنحفظ
            الحاجات دي:
          </p>
          <ul className="avoid-list">
            <li className="avoid-item">بيانات حساب جوجل: الاسم، البريد الإلكتروني، وصورة الحساب.</li>
            <li className="avoid-item">اللي بتكتبه بنفسك: بيانات الطفل (الاسم، سنة الميلاد) والملاحظات اللي تضيفها.</li>
            <li className="avoid-item">الصور والفيديوهات اللي ترفعها للتطبيق.</li>
          </ul>
          <p className="body-text">
            المحتوى العام (المراحل والبطاقات) محفوظ على Cloudflare. بياناتك وبيانات طفلك محفوظة في مساحة خاصة
            لكل حساب على Neon، ومش بتظهر لحساب تاني. الصور والفيديوهات محفوظة على Cloudinary وبتوصل عن طريق روابط
            خاصة.
          </p>
          <p className="body-text">
            مفيش إعلانات، ومفيش بيع للبيانات، ومفيش مشاركة مع أي طرف تالت غير الخدمات اللي بتشغّل التطبيق
            (Cloudflare وNeon وCloudinary وGoogle لتسجيل الدخول).
          </p>
          <p className="body-text">
            عايز تحذف حسابك أو بياناتك؟ ابعت من الإيميل اللي سجلت بيه على meebrain3@gmail.com وبنحذف كل حاجة
            خاصة بحسابك.
          </p>
        </div>

        <div className="auth-panel">
          <h2 className="section-label">In English</h2>
          <p className="body-text">
            Refaq helps parents understand their child's behaviour and respond calmly. To run the app we store:
            the name, email address and profile picture from your Google account; the child details and notes you
            enter yourself; and any images or videos you upload.
          </p>
          <p className="body-text">
            Public content (stages and cards) is served from Cloudflare. Your account data lives in a separate,
            private space for your account only, on Neon. Uploaded media is stored on Cloudinary and served
            through private links.
          </p>
          <p className="body-text">
            There are no ads, no selling of data, and no sharing with third parties beyond the services that run
            the app: Cloudflare, Neon, Cloudinary and Google sign-in.
          </p>
          <p className="body-text">
            To delete your account and data, email meebrain3@gmail.com from the address you signed up with and we
            remove everything belonging to your account.
          </p>
        </div>

        <p className="foot-note">
          <Link to="/">رجوع للرئيسية</Link>
        </p>
      </div>
    </main>
  )
}
