import { useEffect, useState } from 'react'
import { API_BASE } from '../lib/api'
import { useSiteContent } from '../lib/siteContent'
import TopBar from './TopBar.jsx'

// فيديوهات توعوية — من الـAPI (الأدمن هو اللي بيضيفها)، وحالة فاضية محترمة لو لسه مفيش.
export default function VideosPage() {
  const { content: pageContent } = useSiteContent('videos', {})
  const [items, setItems] = useState(null)

  useEffect(() => {
    let alive = true
    fetch(`${API_BASE}/api/videos`, { headers: { accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => {
        if (!alive) return
        const list = Array.isArray(d) ? d : Array.isArray(d?.items) ? d.items : []
        setItems(list)
      })
      .catch(() => alive && setItems([]))
    return () => {
      alive = false
    }
  }, [])

  return (
    <main className="screen">
      <TopBar title={pageContent.title || 'فيديوهات توعوية'} />
      <div className="wrap">
        <p className="page-sub">{pageContent.description || 'فيديوهات قصيرة من دكتور الأطفال — دقيقة أو دقيقتين للموضوع'}</p>

        {items === null && <p className="hint">بيحمّل…</p>}

        {items && items.length === 0 && (
          <div className="empty-card">
            <div className="empty-card-icon">
              <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
                <g fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="5.5" width="18" height="13" rx="3" />
                  <path d="M10.6 9.6l4.2 2.4-4.2 2.4z" />
                </g>
              </svg>
            </div>
            <p className="empty-card-title">{pageContent.emptyTitle || 'الفيديوهات هتظهر هنا قريبًا'}</p>
            <p className="empty-card-sub">{pageContent.emptyDescription || 'بنرتّب المحتوى مع دكتور الأطفال، وأول ما ينزل هتلاقيه هنا على طول.'}</p>
          </div>
        )}

        {items && items.length > 0 && (
          <ul className="vid-list">
            {items.map((v) => (
              <li key={v.id}>
                <a className="vid-card" href={v.url || '#'} target="_blank" rel="noreferrer">
                  <span className="vid-thumb">
                    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                      <g fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="5.5" width="18" height="13" rx="3" />
                        <path d="M10.6 9.6l4.2 2.4-4.2 2.4z" />
                      </g>
                    </svg>
                  </span>
                  <span className="vid-body">
                    <span className="vid-title">{v.title}</span>
                    {v.duration && <span className="vid-meta">{v.duration}</span>}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  )
}
