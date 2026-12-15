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
  const { stageId, name, categoryId } = useParams()
  const location = useLocation()
  const params = new URLSearchParams(location.search)
  const initialTab = params.get('tab') || undefined
  const fallbackName = params.get('name') || undefined
  const { status, data, error } = useJson(`stage-${stageId}.json`)
  const localCategory = data?.categories.find((item) => (categoryId && String(item.id) === String(categoryId)) || item.name === fallbackName || item.name === name)
  const live = useCard(stageId, fallbackName || name, categoryId)
  const category = live.category || localCategory
  const displayName = category?.name || fallbackName || name || 'الفئة'
  // البطاقة ومحتوى المساعد من Worker، مع fallback لملفات JSON المحلية.
  const card = live.card || category?.card || null

  if (stageId === '0-2' && displayName === 'الأكل والوزن') {
    return <FoodWeight stageId={stageId} stageTitle={data?.title} />
  }

  const localSlug = slugFor(stageId, displayName)
  const cmsSlug = categoryId ? `cms-${categoryId}` : null
  const slug = localSlug || (live.assistantContent ? cmsSlug : null)
  if (slug) {
    return (
      <CategoryPage
        key={`${stageId}:${slug}`}
        stageId={stageId}
        slug={slug}
        category={displayName}
        stageTitle={data?.title}
        initialTab={initialTab}
        initialContent={stageId === '6-8' ? undefined : live.assistantContent}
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
              <h1 className="page-title page-title--big">{displayName}</h1>
              {!card && <span className="pending pending--inline">قيد الإعداد</span>}
            </div>

            {card?.mediaUrl && (
              <section className="panel">
                {card.mediaType === 'video' ? (
                  <video className="card-media" src={card.mediaUrl} controls playsInline />
                ) : (
                  <img className="card-media" src={card.mediaUrl} alt={displayName} loading="lazy" />
                )}
              </section>
            )}

            <section className="panel">
              <h2 className="label">الطبيعي في السن ده</h2>
              {card ? (
                <p className="body-text">{card.normal}</p>
              ) : (
                <div className="skeleton">
                  {LINES.map((width, index) => <Line key={index} width={width} />)}
                </div>
              )}
            </section>

            <section className="panel">
              <h2 className="label">جمل تقولها بصوت عالي</h2>
              <ul className="say-list">
                {(card ? card.say : [0, 1, 2]).map((line, index) => (
                  <li key={index} className="say-item">
                    {card ? <span>{line}</span> : <Line width={index === 2 ? '74%' : '100%'} />}
                  </li>
                ))}
              </ul>
            </section>

            <section className="panel">
              <h2 className="label label--warn">ما تعملهوش</h2>
              <ul className="avoid-list">
                {(card ? card.avoid : [0, 1, 2]).map((line, index) => (
                  <li key={index} className="avoid-item">
                    <span className="x-mark"><CrossIcon /></span>
                    {card ? <span>{line}</span> : <Line width={index === 2 ? '80%' : '100%'} />}
                  </li>
                ))}
              </ul>
            </section>

            {(!card || (card.plan && card.plan.length > 0)) && (
              <section className="panel">
                <h2 className="label">خطة التعامل</h2>
                <ol className="plan-list">
                  {(card?.plan || [null, null, null]).map((item, index) => (
                    <li key={index} className="plan-item">
                      {card ? (
                        <span className="plan-text"><CheckIcon />{item}</span>
                      ) : (
                        <Line width={index === 2 ? '76%' : '100%'} />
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
