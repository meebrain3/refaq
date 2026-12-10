import { useParams } from 'react-router-dom'
import { useJson } from '../lib/data'
import { CheckIcon, CrossIcon } from './Icons.jsx'
import TopBar from './TopBar.jsx'
import AdSlot from './AdSlot.jsx'

const LINES = ['100%', '96%', '68%']

function Line({ width = '100%' }) {
  return <span className="line" style={{ width }} />
}

export default function CardView() {
  const { stageId, name } = useParams()
  const { status, data, error } = useJson(`stage-${stageId}.json`)
  const category = data?.categories.find((c) => c.name === name)
  const card = category?.card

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
                {[0, 1, 2].map((i) => (
                  <li key={i} className="say-item">
                    {card ? <span>{card.say[i]}</span> : <Line width={i === 2 ? '74%' : '100%'} />}
                  </li>
                ))}
              </ul>
            </section>

            <section className="panel">
              <h2 className="label label--warn">ما تعملهوش</h2>
              <ul className="avoid-list">
                {[0, 1, 2].map((i) => (
                  <li key={i} className="avoid-item">
                    <span className="x-mark">
                      <CrossIcon />
                    </span>
                    {card ? <span>{card.avoid[i]}</span> : <Line width={i === 2 ? '80%' : '100%'} />}
                  </li>
                ))}
              </ul>
            </section>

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

            <p className="source">
              <span className="source-dot" />
              المصدر: خريطة تصنيف كلام الأهل
            </p>

            <AdSlot />
          </>
        )}
      </div>
    </main>
  )
}
