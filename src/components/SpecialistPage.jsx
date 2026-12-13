import { useEffect, useState } from 'react'
import { API_BASE } from '../lib/api'
import { useSiteContent } from '../lib/siteContent'
import TopBar from './TopBar.jsx'

// التواصل مع متخصص — نفس شاشة التطبيق: البيانات من الـAPI، ولو مفيش بيانات حالة واضحة مش شاشة فاضية.
export default function SpecialistPage() {
  const { content: pageContent } = useSiteContent('specialist', {})
  const [data, setData] = useState(null)
  const [state, setState] = useState('loading')

  useEffect(() => {
    let alive = true
    fetch(`${API_BASE}/api/specialist`, { headers: { accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!alive) return
        const value = d && 'specialist' in d ? d.specialist : d
        setData(value && (value.name || value.phone) ? value : null)
        setState('ready')
      })
      .catch(() => {
        if (!alive) return
        setData(null)
        setState('ready')
      })
    return () => {
      alive = false
    }
  }, [])

  return (
    <main className="screen">
      <TopBar title={pageContent.title || 'التواصل مع متخصص'} />
      <div className="wrap">
        <p className="page-sub">{pageContent.description || 'دكتور أطفال متابع لمحتوى براعم'}</p>

        {state === 'loading' && <p className="hint">بيحمّل…</p>}

        {state === 'ready' && !data && (
          <div className="empty-card">
            <div className="empty-card-icon">
              <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
                <g fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="7" r="3.4" />
                  <path d="M4.6 20c.5-3.6 3.6-6 7.4-6s6.9 2.4 7.4 6" />
                </g>
              </svg>
            </div>
            <p className="empty-card-title">{pageContent.emptyTitle || 'بيانات المتخصص هتظهر هنا قريبًا'}</p>
            <p className="empty-card-sub">{pageContent.emptyDescription || 'بنرتّب المواعيد مع دكتور الأطفال، وأول ما تتأكد هتلاقيها هنا.'}</p>
          </div>
        )}

        {state === 'ready' && data && (
          <div className="sp-card">
            <div className="sp-avatar">
              <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true">
                <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="7" r="3.4" />
                  <path d="M4.6 20c.5-3.6 3.6-6 7.4-6s6.9 2.4 7.4 6" />
                  <path d="M12 14.6v3.2M10.4 16.2h3.2" />
                </g>
              </svg>
            </div>
            {data.name && <p className="sp-name">{data.name}</p>}
            {data.specialty && <p className="sp-spec">{data.specialty}</p>}

            {Array.isArray(data.hours) && data.hours.length > 0 && (
              <div className="sp-hours">
                <p className="sp-hours-title">مواعيد العمل</p>
                {data.hours.map((h) => (
                  <p key={h} className="sp-hours-line">
                    {h}
                  </p>
                ))}
              </div>
            )}

            <div className="sp-actions">
              {data.phone && (
                <a className="sp-btn sp-btn--call" href={`tel:${data.phone}`}>
                  اتصل
                </a>
              )}
              {data.whatsapp && (
                <a
                  className="sp-btn sp-btn--wa"
                  href={`https://wa.me/${String(data.whatsapp).replace(/[^\d]/g, '')}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  واتساب
                </a>
              )}
            </div>
          </div>
        )}
      </div>
    </main>
  )
}
