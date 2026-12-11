import { useLocation, useParams } from 'react-router-dom'
import { useJson } from '../lib/data'
import { useCard } from '../lib/cards'
import { CheckIcon, CrossIcon } from './Icons.jsx'
import TopBar from './TopBar.jsx'
import FoodWeight from './FoodWeight.jsx'
import CategoryPage from './CategoryPage.jsx'
import { slugFor } from '../lib/categoryContent.js'

const LINES = ['100%', '96%', '68%']

function Line({ width = '100%' }) {
  return <span className="line" style={{ width }} />
}

export default function CardView() {
  const { stageId, name } = useParams()
  const initialTab = new URLSearchParams(useLocation().search).get('tab') || undefined
  const { status, data, error } = useJson(`stage-${stageId}.json`)
  const category = data?.categories.find((c) => c.name === name)
  const live = useCard(stageId, name)
  // البطاقة من D1 (اللي لوحة الإدارة بتعدّله)، والملف المحلي fallback لو الـ API مش رادّ
  const card = live.card || category?.card || null

  // تجربة المساعد الذكي: صفحة فئة «الأكل والوزن» في مرحلة 0-2 لها واجهة خاصة
  // (محتوى الفئة + المساعد). باقي الفئات والمراحل زي ما هي.
  if (stageId === '0-2' && name === 'الأكل والوزن') {
    return <FoodWeight stageId={stageId} stageTitle={data?.title} />
  }

  // باقي فئات المرحلة 0-2: نفس شكل صفحة الأكل والوزن (تبويبات + دروس + محاكاة + متابعة + مساعد)،
  // وكل فئة بمحتواها من /data/assistant/0-2/<slug>.json. الفئات اللي ملهاش ملف بتفضل على البطاقة القديمة.
  const slug = slugFor(stageId, name)
  if (slug) {
    return (
      <CategoryPage
        stageId={stageId}
        slug={slug}
        category={name}
        stageTitle={data?.title}
        initialTab={initialTab}
      />
    )
  }

  return (
    <main className="screen">
      <TopBar back={`/stage/${stageId}`} title={data ? data.title : 'البطاقة'} />

      <div className="wrap">
        {status === 'loading' && <p className="hint">بيحمّل…</p>}
        {status === 'error' && <p className="hint hint--error">{error}</p>}

        {status === 'ready' && !category && (
          <p className="hint hint--error">الفئة دي مش موجودة في المرحلة.</p>
        )}

        {category && (
          <>
            <div className="card-head">
              <p className="kicker">{data.title}</p>
              <h1 className="page-title page-title--big">{category.name}</h1>
              {!card && <span className="pending pending--inline">قيد الإعداد</span>}
            </div>

            {card?.mediaUrl && (
              <section className="panel">
                {card.mediaType === 'video' ? (
                  <video className="card-media" src={card.mediaUrl} controls playsInline />
                ) : (
                  <img className="card-media" src={card.mediaUrl} alt={category.name} loading="lazy" />
                )}
              </section>
            )}

            <section className="panel">
              <h2 className="label">الطبيعي في السن ده</h2>
              {card ? (
                <p className="body-text">{card.normal}</p>
              ) : (
                <div className="skeleton">
                  {LINES.map((w, i) => (
                    <Line key={i} width={w} />
                  ))}
                </div>
              )}
            </section>

            <section className="panel">
              <h2 className="label">جمل تقولها بصوت عالي</h2>
              <ul className="say-list">
                {(card ? card.say : [0, 1, 2]).map((line, i) => (
                  <li key={i} className="say-item">
                    {card ? <span>{line}</span> : <Line width={i === 2 ? '74%' : '100%'} />}
                  </li>
                ))}
              </ul>
            </section>

            <section className="panel">
              <h2 className="label label--warn">ما تعملهوش</h2>
              <ul className="avoid-list">
                {(card ? card.avoid : [0, 1, 2]).map((line, i) => (
                  <li key={i} className="avoid-item">
                    <span className="x-mark">
                      <CrossIcon />
                    </span>
                    {card ? <span>{line}</span> : <Line width={i === 2 ? '80%' : '100%'} />}
                  </li>
                ))}
              </ul>
            </section>

            {(!card || (card.plan && card.plan.length > 0)) && (
            <section className="panel">
              <h2 className="label">خطة التعامل</h2>
              <ol className="plan-list">
                {(card?.plan || [null, null, null]).map((item, i) => (
                  <li key={i} className="plan-item">
                    {card ? (
                      <span className="plan-text">
                        <CheckIcon />
                        {item}
                      </span>
                    ) : (
                      <Line width={i === 2 ? '76%' : '100%'} />
                    )}
                  </li>
                ))}
              </ol>
            </section>
            )}

            <p className="source">
              <span className="source-dot" />
              المصدر: خريطة تصنيف كلام الأهل
            </p>

          </>
        )}
      </div>
    </main>
  )
}
