import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useJson } from '../lib/data'
import { useSiteContent } from '../lib/siteContent'
import TopBar from './TopBar.jsx'

// المساعد — نفس فكرة التطبيق: اختار المرحلة والفئة، والمساعد بيفتح جوه الفئة بنفس سياقها.
export default function AssistantPicker() {
  const { status, data } = useJson('index.json')
  const { content: pageContent } = useSiteContent('assistant', {})
  const stages = status === 'ready' && Array.isArray(data?.stages) ? data.stages : []
  const [stageId, setStageId] = useState('0-2')
  const stageData = useJson(`stage-${stageId}.json`)
  const rowsJson = useJson(`stage-rows.json`)
  const rows = rowsJson.status === 'ready' ? rowsJson.data?.[stageId] ?? [] : []
  const categories = Array.isArray(stageData.data?.categories)
    ? stageData.data.categories
    : rows.map((row) => ({ ...row, name: row.name }))
  const base = import.meta.env.BASE_URL

  useEffect(() => {
    if (stages.length && !stages.some((s) => s.id === stageId)) setStageId(stages[0].id)
  }, [stages, stageId])

  return (
    <main className="screen">
      <TopBar title="المساعد" />
      <div className="wrap">
        <p className="page-sub">{pageContent.description || 'اختار المرحلة والفئة، واسأل عن أي موقف — الإجابة بتيجي بخطة عملية.'}</p>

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
          {categories.map((category, index) => {
            const visual = rows.find((row) => row.name === category.name || row.link === category.name || row.links?.includes(category.name))
              || rows[index]
            const categoryId = category.id
            const to = categoryId
              ? `/stage/${stageId}/category/${encodeURIComponent(categoryId)}?tab=assistant`
              : `/stage/${stageId}/card/${encodeURIComponent(category.name)}?tab=assistant`
            return (
              <li key={categoryId || category.name}>
                <Link className="asst-row" to={to}>
                  <span className="asst-avatar" style={{ background: visual?.bg?.[0] }}>
                    <span className="avatar-live">
                      {visual?.avatar || visual?.photo ? (
                        <img src={`${base}${visual.avatar || visual.photo}`} alt="" loading="lazy" decoding="async" />
                      ) : <span className="asst-avatar-fallback" aria-hidden="true">{category.name?.slice(0, 1)}</span>}
                    </span>
                  </span>
                  <span className="asst-name">{category.name}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
    </main>
  )
}
