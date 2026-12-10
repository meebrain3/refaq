import { Link, useParams } from 'react-router-dom'
import { useJson } from '../lib/data'
import { StarIcon } from './Icons.jsx'
import TopBar from './TopBar.jsx'
import STAGE_ROWS from '../data/stage-rows.json'

// كل صف في شاشة المرحلة صورة كاملة زي ما المستخدم رسمها: السهم والأيقونة والاسم والصورة.
// stage-rows.json فيه ترتيب الصفوف لكل مرحلة، وكل صف مربوط باسم الفئة في بيانات المرحلة.
export default function SituationList() {
  const { stageId } = useParams()
  const { status, data, error } = useJson(`stage-${stageId}.json`)
  const rows = STAGE_ROWS[stageId]
  const base = import.meta.env.BASE_URL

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
              <p className="hint">مرتبة من الأكثر تكراراً</p>
              {data.readyCount === 0 && (
                <p className="hint hint--soft">النصوص لسه بتتكتب · الشكل ده هو الخريطة زي ما هي</p>
              )}
            </div>

            {rows ? (
              <ul className="rows-img">
                {rows.map((row) => {
                  const img = (
                    <img
                      className="row-img"
                      src={`${base}stages/${stageId}/${row.file}.webp`}
                      alt={row.name}
                      width={row.w}
                      height={row.h}
                      loading="lazy"
                      decoding="async"
                    />
                  )
                  return (
                    <li key={row.file}>
                      {row.link ? (
                        <Link
                          className="row-card"
                          to={`/stage/${stageId}/card/${encodeURIComponent(row.link)}`}
                          aria-label={row.name}
                        >
                          {img}
                        </Link>
                      ) : (
                        <span className="row-card row-card--plain">{img}</span>
                      )}
                    </li>
                  )
                })}
              </ul>
            ) : (
              <ul className="list list--rows">
                {data.categories.map((cat) => (
                  <li key={cat.name}>
                    <Link
                      className="row"
                      to={`/stage/${stageId}/card/${encodeURIComponent(cat.name)}`}
                    >
                      <span className="row-body">
                        <span className="row-title">{cat.name}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}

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
