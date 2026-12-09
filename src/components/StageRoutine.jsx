import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useJson } from '../lib/data'
import { longDate, num, shortDay } from '../lib/format'
import {
  checksOn,
  dateKey,
  lastDays,
  readState,
  starDays,
  toggleCheck,
  totalStars,
  writeState
} from '../lib/storage'
import { CheckIcon, StarIcon } from './Icons.jsx'
import TopBar from './TopBar.jsx'

const PLACEHOLDER_ROWS = 4
const WIDTHS = ['82%', '64%', '88%', '58%']

export default function StageRoutine() {
  const { stageId } = useParams()
  const { status, data, error } = useJson(`stage-${stageId}.json`)
  const [state, setState] = useState(() => readState())

  const items = data?.routine || []
  const rows = items.length ? items : Array.from({ length: PLACEHOLDER_ROWS }, () => null)
  const today = dateKey()
  const checked = checksOn(state, stageId)
  const week = useMemo(() => lastDays(7), [])
  const stars = data ? starDays(state, stageId, rows.length) : []
  const total = data ? totalStars(state, stageId, rows.length) : 0
  const doneToday = rows.length > 0 && checked.length >= rows.length

  function onToggle(index) {
    const next = toggleCheck(state, stageId, index)
    setState(next)
    writeState(next)
  }

  return (
    <main className="screen">
      <TopBar back={`/stage/${stageId}`} title="روتين المرحلة" />

      <div className="wrap">
        {status === 'loading' && <p className="hint">بيحمّل…</p>}
        {status === 'error' && <p className="hint hint--error">{error}</p>}

        {status === 'ready' && (
          <>
            <div className="stage-head">
              <h1 className="page-title">روتين المرحلة</h1>
              <p className="hint">
                {data.title} · {longDate()}
              </p>
            </div>

            <section className="panel">
              <div className="panel-head">
                <h2 className="label">تشييك اليوم</h2>
                <span className="counter" dir="ltr">
                  {num(checked.length)} / {num(rows.length)}
                </span>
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
                  خلّصت روتين اليوم، خدت نجمة.
                </p>
              ) : (
                <p className="star-note">النجمة بتتفتح لما تخلّص بنود اليوم كلها.</p>
              )}
            </section>

            <section className="panel">
              <div className="panel-head">
                <h2 className="label">آخر سبعة أيام</h2>
                <span className="counter">{num(total)} نجمة</span>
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
              رجوع للمواقف
            </Link>
          </>
        )}
      </div>
    </main>
  )
}
