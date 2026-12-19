import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useJson } from '../lib/data'
import { useSiteContent } from '../lib/siteContent'
import { NextIcon, StarIcon } from './Icons.jsx'
import TopBar from './TopBar.jsx'
import STAGE_ROWS from '../data/stage-rows.json'
import STAGE_HEADS from '../data/stage-heads.json'
import HtmlRow, { rowStyle } from './HtmlRow.jsx'

// كل صف في شاشة المرحلة صورة كاملة زي ما المستخدم رسمها: السهم والأيقونة والاسم والصورة.
// stage-rows.json فيه ترتيب الصفوف لكل مرحلة، وكل صف مربوط باسم الفئة في بيانات المرحلة.
export default function SituationList() {
  const { stageId } = useParams()
  const { status, data, error } = useJson(`stage-${stageId}.json`)
  const { content: stageContent } = useSiteContent(`stage-${stageId}`, {})
  const rows = STAGE_ROWS[stageId]
  const head = STAGE_HEADS[stageId]
  const base = import.meta.env.BASE_URL
  // صف واحد بس فيه اسمين (زي آخر صف في 3-5 و6-8) بيفتح اختيار بينهم
  const [openRow, setOpenRow] = useState(null)
  const displayTitle = stageContent.title || data?.title || 'المواقف'

  return (
    <main className="screen">
      <TopBar back="/" title={displayTitle} />

      <div className="wrap">
        {status === 'loading' && <p className="hint">بيحمّل…</p>}
        {status === 'error' && <p className="hint hint--error">{error}</p>}

        {status === 'ready' && (
          <>
            <div className="stage-banner">
              {(head || stageContent.headerUrl) && (
                <img
                  className="stage-banner-img"
                  src={stageContent.headerUrl || `${base}stages/header/${stageId}-head.webp`}
                  alt={displayTitle}
                  width={head?.w || 800}
                  height={head?.h || 220}
                  decoding="async"
                />
              )}
              {head && data.readyCount === 0 && (
                <p
                  className="stage-banner-note"
                  style={{
                    left: `${head.note[0] * 100}%`,
                    top: `${head.note[1] * 100}%`,
                    width: `${(head.note[2] - head.note[0]) * 100}%`,
                    height: `${(head.note[3] - head.note[1]) * 100}%`,
                  }}
                >
                  النصوص لسه بتتكتب · الشكل ده هو الخريطة زي ما هي
                </p>
              )}
            </div>
            {stageContent.intro && <p className="body-text">{stageContent.intro}</p>}

            {Array.isArray(data.categories) && data.categories.length > 0 ? (
              <ul className="rows-img">
                {data.categories.map((cat) => {
                  const visual = rows?.find((row) => row.name === cat.name || row.link === cat.name || row.links?.includes(cat.name))
                  const inner = visual?.icon ? (
                    <HtmlRow row={{ ...visual, name: cat.name }} base={base} />
                  ) : visual?.file ? (
                    <img
                      className="row-img"
                      src={`${base}stages/${stageId}/${visual.file}.webp`}
                      alt={cat.name}
                      width={visual.w}
                      height={visual.h}
                      loading="lazy"
                      decoding="async"
                    />
                  ) : (
                    <span className="row-body"><span className="row-title">{cat.name}</span></span>
                  )
                  const to = cat.id
                    ? `/stage/${stageId}/category/${encodeURIComponent(cat.id)}?name=${encodeURIComponent(cat.name)}`
                    : `/stage/${stageId}/card/${encodeURIComponent(cat.name)}`
                  return (
                    <li key={cat.id || cat.name}>
                      <Link
                        className={visual?.icon ? 'hrow' : visual?.file ? 'row-card' : 'row'}
                        style={visual?.icon ? rowStyle(visual, stageId) : undefined}
                        to={to}
                        aria-label={`${cat.name}${cat.count ? `، ${cat.count} حالة` : ''}`}
                      >
                        {inner}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            ) : rows ? (
              <ul className="rows-img">
                {rows.map((row) => {
                  // لو الصف له أيقونة وصورة مقصوصين، بنبنيه HTML؛ غير كده بنعرض الصورة الكاملة زي الأول
                  const inner = row.icon ? (
                    <HtmlRow row={row} base={base} />
                  ) : (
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
                  if (row.links) {
                    const open = openRow === row.file
                    return (
                      <li key={row.file}>
                        <div className="row-choice">
                          <button
                            type="button"
                            className={row.icon ? 'hrow hrow--btn' : 'row-card row-card--btn'}
                            style={row.icon ? rowStyle(row, stageId) : undefined}
                            aria-expanded={open}
                            aria-label={row.name}
                            onClick={() => setOpenRow(open ? null : row.file)}
                          >
                            {inner}
                          </button>
                          {open && (
                            <ul className="choice-list">
                              {row.links.map((name) => (
                                <li key={name}>
                                  <Link
                                    className="choice-item"
                                    to={`/stage/${stageId}/card/${encodeURIComponent(name)}`}
                                  >
                                    <span className="choice-name">{name}</span>
                                    <span className="chev chev--small">
                                      <NextIcon />
                                    </span>
                                  </Link>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </li>
                    )
                  }
                  return (
                    <li key={row.file}>
                      {row.link ? (
                        <Link
                          className={row.icon ? 'hrow' : 'row-card'}
                          style={row.icon ? rowStyle(row, stageId) : undefined}
                          to={`/stage/${stageId}/card/${encodeURIComponent(row.link)}`}
                          aria-label={row.name}
                        >
                          {inner}
                        </Link>
                      ) : (
                        <span
                          className={row.icon ? 'hrow hrow--plain' : 'row-card row-card--plain'}
                          style={row.icon ? rowStyle(row, stageId) : undefined}
                        >
                          {inner}
                        </span>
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
              {stageContent.routineTitle || 'روتين المرحلة'}
            </Link>
          </>
        )}
      </div>
    </main>
  )
}
