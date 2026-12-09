import { Link, useParams } from 'react-router-dom'
import { useJson } from '../lib/data'
import { num } from '../lib/format'
import { NextIcon, StarIcon } from './Icons.jsx'
import TopBar from './TopBar.jsx'

export default function SituationList() {
  const { stageId } = useParams()
  const { status, data, error } = useJson(`stage-${stageId}.json`)

  return (
    <main className="screen">
      <TopBar back="/" title={data ? data.title : 'المواقف'} />

      <div className="wrap">
        {status === 'loading' && <p className="hint">بيحمّل…</p>}
        {status === 'error' && <p className="hint hint--error">{error}</p>}

        {status === 'ready' && (
          <>
            <div className="stage-head">
              <h1 className="page-title">{data.title}</h1>
              <p className="hint">
                {num(data.cases)} حالة · {num(data.categoryCount)} فئة · مرتبة من الأكثر تكراراً
              </p>
              {data.readyCount === 0 && (
                <p className="hint hint--soft">النصوص لسه بتتكتب · الشكل ده هو الخريطة زي ما هي</p>
              )}
            </div>

            <ul className="list list--rows">
              {data.categories.map((cat) => (
                <li key={cat.name}>
                  <Link
                    className="row"
                    to={`/stage/${stageId}/card/${encodeURIComponent(cat.name)}`}
                  >
                    <span className="rank">{cat.rank}</span>
                    <span className="row-body">
                      <span className="row-title">{cat.name}</span>
                      {!cat.card && data.readyCount > 0 && <span className="pending">قيد الإعداد</span>}
                    </span>
                    <span className="row-count">{num(cat.count)}</span>
                    <span className="chev chev--small">
                      <NextIcon />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>

            <Link className="btn btn--ghost btn--wide" to={`/stage/${stageId}/routine`}>
              <StarIcon />
              روتين المرحلة
            </Link>
          </>
        )}
      </div>
    </main>
  )
}
