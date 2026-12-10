import { Link } from 'react-router-dom'
import { useJson } from '../lib/data'
import { NextIcon } from './Icons.jsx'
import AuthChip from './AuthChip.jsx'

export default function StagePicker() {
  const { status, data, error } = useJson('index.json')

  return (
    <main className="screen">
      <div className="wrap">
        <div className="hero">
          <h1 className="brand">
            براعم<span className="brand-dot">.</span>
          </h1>
          <p className="lead">
            اختار عمر الطفل، وبعدها الموقف اللي بتمر بيه. البطاقة بتقولك إيه الطبيعي في السن ده، وجمل تقولها،
            وإيه اللي ما تعملهوش، وخطة عملية.
          </p>
        </div>

        <AuthChip />

        <h2 className="section-label">المراحل</h2>

        {status === 'loading' && <p className="hint">بيحمّل…</p>}
        {status === 'error' && <p className="hint hint--error">{error}</p>}

        {status === 'ready' && (
          <ul className="list">
            {data.stages.map((stage) => (
              <li key={stage.id}>
                <Link className="stage-card" to={`/stage/${stage.id}`}>
                  <span className="stage-body">
                    <span className="stage-title">{stage.title}</span>
                  </span>
                  <span className="chev">
                    <NextIcon />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}

      </div>
    </main>
  )
}
