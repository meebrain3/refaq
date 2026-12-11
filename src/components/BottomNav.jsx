import { Link, useLocation } from 'react-router-dom'
import { useJson } from '../lib/data'


// شريط تنقل تحت: أيقونات أهم فئات المرحلة، و«المراحل» في النص بالظبط.
// الـ17 فئة كتير على شريط واحد، فبنعرض 6 (3 من كل ناحية) + «الكل» في الطرف.
export default function BottomNav() {
  const { pathname } = useLocation()
  const stageId = (pathname.match(/\/stage\/([^/]+)/) || [])[1] || '0-2'
  const { status, data } = useJson('stage-rows.json')
  const rows = status === 'ready' && data?.[stageId] ? data[stageId].slice(0, 6) : []
  const base = import.meta.env.BASE_URL

  const item = (row) => (
    <Link
      key={row.file}
      className="bnav-item"
      to={`/stage/${stageId}/card/${encodeURIComponent(row.name)}`}
      aria-label={row.name}
    >
      <span className="bnav-icon" style={{ background: row.bg?.[0] }}>
        <img src={`${base}${row.avatar || row.photo}`} alt="" loading="lazy" decoding="async" />
      </span>
      <span className="bnav-label">{row.name}</span>
    </Link>
  )

  return (
    <nav className="bnav" aria-label="تنقل سريع">
      <div className="bnav-inner">
      <Link className="bnav-all" to={`/stage/${stageId}`} aria-label="كل الفئات">
        <span className="bnav-all-icon">+</span>
        <span className="bnav-label">الكل</span>
      </Link>

      <div className="bnav-row">{rows.slice(0, 3).map(item)}</div>

      <Link className={`bnav-center${pathname === '/' ? ' bnav-center--on' : ''}`} to="/" aria-label="المراحل">
        <span className="bnav-center-btn">
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
            <g fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </g>
          </svg>
        </span>
        <span className="bnav-center-label">المراحل</span>
      </Link>

      <div className="bnav-row">{rows.slice(3, 6).map(item)}</div>
      </div>
    </nav>
  )
}
