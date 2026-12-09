import { Link } from 'react-router-dom'
import { BackIcon } from './Icons.jsx'

export default function TopBar({ back, title, action }) {
  return (
    <header className="topbar">
      <div className="wrap topbar-inner">
        {back ? (
          <Link to={back} className="icon-btn" aria-label="رجوع">
            <BackIcon />
          </Link>
        ) : (
          <span className="icon-btn icon-btn--ghost" aria-hidden="true" />
        )}
        <span className="topbar-title">{title}</span>
        {action || <span className="icon-btn icon-btn--ghost" aria-hidden="true" />}
      </div>
    </header>
  )
}
