import { Link } from 'react-router-dom'

// بانر المراحل في أول الشاشة الرئيسية: كل المراحل في صف واحد، كل واحدة قابلة للضغط
// وبتفتح صفحة المرحلة. الأرقام لاتينية وواضحة، والعناصر بتتوزّع على العرض
// (flex:1 + min-width:0) عشان يشتغل سواء المراحل 5 أو 6 من غير ما يطلع بره الشاشة.
const rangeOf = (id) => {
  const [a, b] = String(id).split('-')
  return b ? `${a}–${b}` : String(id)
}

export default function StagesBanner({ stages = [] }) {
  if (!stages.length) return null

  return (
    <section className="stages-banner" aria-label="اختار عمر الطفل">
      <div className="stages-banner-head">
        <p className="stages-banner-overline">دليل بسيط للأهل</p>
        <h1 className="stages-banner-title">اختار عمر الطفل</h1>
      </div>

      <ul className="stages-banner-row">
        {stages.map((stage) => (
          <li key={stage.id} className="stages-banner-cell">
            <Link className="stages-tile" to={`/stage/${stage.id}`} aria-label={stage.title}>
              <span className="stages-tile-range">{`\u200E${rangeOf(stage.id)}\u200E`}</span>
              <span className="stages-tile-meta">
                {`\u200E${stage.categoryCount ?? 0}\u200E فئة`}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
