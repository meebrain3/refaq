import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useJson } from '../lib/data'
import { useSiteContent } from '../lib/siteContent'
import { shortDay } from '../lib/format'
import {
  checksOn,
  dateKey,
  lastDays,
  readState,
  starDays,
  toggleCheck,
  writeState
} from '../lib/storage'
import { CheckIcon, StarIcon } from './Icons.jsx'
import TopBar from './TopBar.jsx'

const PLACEHOLDER_ROWS = 4
const WIDTHS = ['82%', '64%', '88%', '58%']

export default function StageRoutine() {
  const { stageId } = useParams()
  const { status, data, error } = useJson(`stage-${stageId}.json`)
  const { content: pageContent } = useSiteContent(`stage-${stageId}`, {})
  const { content: routineContent } = useSiteContent('routine', {})
  const [state, setState] = useState(() => readState())

  const items = Array.isArray(pageContent.routine) ? pageContent.routine : data?.routine || []
  const title = pageContent.routineTitle || routineContent.title || 'روتين المرحلة'
  const rows = items.length ? items : Array.from({ length: PLACEHOLDER_ROWS }, () => null)
  const today = dateKey()
  const checked = checksOn(state, stageId)
  const week = useMemo(() => lastDays(7), [])
  const stars = data ? starDays(state, stageId, rows.length) : []
  const doneToday = rows.length > 0 && checked.length >= rows.length

  function onToggle(index) {
    const next = toggleCheck(state, stageId, index)
    setState(next)
    writeState(next)
  }

  return (
    <main className="screen">
      <TopBar back={`/stage/${stageId}`} title={title} />

      <div className="wrap">
        {status === 'loading' && <p className="hint">بيحمّل…</p>}
        {status === 'error' && <p className="hint hint--error">{error}</p>}

        {status === 'ready' && (
          <>
            <div className="stage-head">
              <h1 className="page-title">{title}</h1>
              <p className="hint">{data.title}</p>
            </div>
            {pageContent.routineIntro && <p className="body-text">{pageContent.routineIntro}</p>}

            <section className="panel">
              <div className="panel-head">
                <h2 className="label">{pageContent.todayTitle || routineContent.todayTitle || 'تشييك اليوم'}</h2>
              </div>

              <ul className="check-list">
                {rows.map((item, index) => {
                  const on = checked.includes(index)
                  return (
                    <li key={index}>
                      <button
                        type="button"
                        className={`check ${on ? 'check--on' : ''}`}
                        onClick={() => onToggle(index)}
                        aria-pressed={on}
                      >
                        <span className="box">{on && <CheckIcon />}</span>
                        {item ? (
                          <span className="check-text">{item}</span>
                        ) : (
                          <span className="line" style={{ width: WIDTHS[index % WIDTHS.length] }} />
                        )}
                      </button>
                    </li>
                  )
                })}
              </ul>

              {doneToday ? (
                <p className="star-note star-note--on">
                  <StarIcon filled />
                  {pageContent.doneText || routineContent.doneText || 'خلّصت روتين اليوم، خدت نجمة.'}
                </p>
              ) : (
                <p className="star-note">{pageContent.incompleteText || routineContent.incompleteText || 'النجمة بتتفتح لما تخلّص بنود اليوم كلها.'}</p>
              )}
            </section>

            <section className="panel">
              <div className="panel-head">
                <h2 className="label">{pageContent.previousTitle || routineContent.previousTitle || 'الأيام الماضية'}</h2>
              </div>
              <ul className="week">
                {week.map(({ key, date }) => {
                  const earned = stars.includes(key)
                  return (
                    <li key={key} className={`day ${key === today ? 'day--today' : ''}`}>
                      <span className="day-name">{shortDay(date)}</span>
                      <span className={`day-star ${earned ? 'day-star--on' : ''}`}>
                        <StarIcon filled={earned} size={16} />
                      </span>
                    </li>
                  )
                })}
              </ul>
            </section>

            <Link className="btn btn--ghost btn--wide" to={`/stage/${stageId}`}>
              {pageContent.backLabel || routineContent.backLabel || 'رجوع للمواقف'}
            </Link>
          </>
        )}
      </div>
    </main>
  )
}
