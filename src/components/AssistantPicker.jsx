import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useJson } from '../lib/data'
import TopBar from './TopBar.jsx'

// المساعد — نفس فكرة التطبيق: اختار المرحلة والفئة، والمساعد بيفتح جوه الفئة بنفس سياقها.
export default function AssistantPicker() {
  const { status, data } = useJson('index.json')
  const stages = status === 'ready' && Array.isArray(data?.stages) ? data.stages : []
  const [stageId, setStageId] = useState('0-2')
  const rowsJson = useJson(`stage-rows.json`)
  const rows = rowsJson.status === 'ready' ? rowsJson.data?.[stageId] ?? [] : []
  const base = import.meta.env.BASE_URL

  useEffect(() => {
    if (stages.length && !stages.some((s) => s.id === stageId)) setStageId(stages[0].id)
  }, [stages, stageId])

  return (
    <main className="screen">
      <TopBar title="المساعد" />
      <div className="wrap">
        <p className="page-sub">اختار المرحلة والفئة، واسأل عن أي موقف — الإجابة بتيجي بخطة عملية.</p>

        {stages.length > 0 && (
          <div className="stage-chips">
            {stages.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`stage-chip${s.id === stageId ? ' is-on' : ''}`}
                onClick={() => setStageId(s.id)}
              >
                {s.title}
              </button>
            ))}
          </div>
        )}

        {rows.length === 0 && <p className="hint">بيحمّل…</p>}

        <ul className="asst-list">
          {rows.map((row) => (
            <li key={row.file}>
              <Link className="asst-row" to={`/stage/${stageId}/card/${encodeURIComponent(row.name)}?tab=assistant`}>
                <span className="asst-avatar" style={{ background: row.bg?.[0] }}>
                  <span className="avatar-live">
                    <img src={`${base}${row.avatar || row.photo}`} alt="" loading="lazy" decoding="async" />
                  </span>
                </span>
                <span className="asst-name">{row.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </main>
  )
}
