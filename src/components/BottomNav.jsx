import { Link, useLocation } from 'react-router-dom'

// شريط التنقل تحت — نفس شريط التطبيق بالظبط (5 عناصر):
// [متخصص][فيديوهات] — «المراحل» في النص طالعة لفوق — [المفضلة][المساعد]
// كل عنصر بياخد مساحة متساوية (flex:1 + min-width:0) عشان الشريط مطلعش بره الشاشة على أي مقاس.

function StagesIcon() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
        <path d="M4 7h16M4 12h16M4 17h16" />
      </g>
    </svg>
  )
}

function DoctorIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="7" r="3.4" />
        <path d="M4.6 20c.5-3.6 3.6-6 7.4-6s6.9 2.4 7.4 6" />
        <path d="M12 14.6v3.2M10.4 16.2h3.2" />
      </g>
    </svg>
  )
}

function VideoIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="5.5" width="18" height="13" rx="3" />
        <path d="M10.6 9.6l4.2 2.4-4.2 2.4z" />
      </g>
    </svg>
  )
}

function HeartIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path
        d="M12 20s-7.2-4.3-7.2-9.1A4.1 4.1 0 0 1 12 8.4a4.1 4.1 0 0 1 7.2 2.5C19.2 15.7 12 20 12 20z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function ChatIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 12.4c0 3.6-3.6 6.5-8 6.5-.9 0-1.8-.1-2.6-.3L5 20l.9-3.2C4.7 15.7 4 14.1 4 12.4 4 8.8 7.6 6 12 6s8 2.8 8 6.4z" />
      </g>
    </svg>
  )
}

export default function BottomNav() {
  const { pathname } = useLocation()
  const slot = (key, to, label, Icon, on) => (
    <Link
      key={key}
      className={`bnav-slot${on ? ' is-on' : ''}`}
      to={to}
      aria-label={label}
      aria-current={on ? 'page' : undefined}
    >
      <span className="bnav-slot-icon">
        <Icon />
      </span>
      <span className="bnav-slot-label">{label}</span>
    </Link>
  )

  const onStages = pathname === '/' || pathname.startsWith('/stage/')

  return (
    <nav className="bnav" aria-label="تنقل سريع">
      <div className="bnav-inner">
        {slot('specialist', '/specialist', 'متخصص', DoctorIcon, pathname === '/specialist')}
        {slot('videos', '/videos', 'فيديوهات', VideoIcon, pathname === '/videos')}

        <Link className={`bnav-center${onStages ? ' bnav-center--on' : ''}`} to="/" aria-label="المراحل">
          <span className="bnav-center-btn">
            <StagesIcon />
          </span>
          <span className="bnav-center-label">المراحل</span>
        </Link>

        {slot('saved', '/favorites', 'المفضلة', HeartIcon, pathname === '/favorites')}
        {slot('assistant', '/assistant', 'المساعد', ChatIcon, pathname === '/assistant')}
      </div>
    </nav>
  )
}
