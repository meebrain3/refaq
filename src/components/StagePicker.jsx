import { Link } from 'react-router-dom'
import { useJson } from '../lib/data'
import { num } from '../lib/format'
import { NextIcon } from './Icons.jsx'
import AuthChip from './AuthChip.jsx'

export default function StagePicker() {
  const { status, data, error } = useJson('index.json')

  return (
    <main className="screen">
      <div className="wrap">
        <div className="hero">
          <h1 className="brand">
            رِفق<span className="brand-dot">.</span>
          </h1>
          <p className="lead">
            اختار عمر الطفل، وبعدها الموقف اللي بتمر بيه. البطاقة بتقولك إيه الطبيعي في السن ده، وثلاث جمل تقولها،
            وإيه اللي ما تعملهوش، وخطة ثلاثة أيام.
          </p>
        </div>

        <AuthChip />

        <h2 className="section-label">المراحل الست</h2>

        {status === 'loading' && <p className="hint">بيحمّل…</p>}
        {status === 'error' && <p className="hint hint--error">{error}</p>}

        {status === 'ready' && (
          <ul className="list">
            {data.stages.map((stage) => (
              <li key={stage.id}>
                <Link className="stage-card" to={`/stage/${stage.id}`}>
                  <span className="stage-badge">{stage.id}</span>
                  <span className="stage-body">
                    <span className="stage-title">{stage.title}</span>
                    <span className="hint">
                      {num(stage.cases)} حالة مصنّفة · {num(stage.categoryCount)} فئة
                    </span>
                  </span>
                  <span className="chev">
                    <NextIcon />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}

        {status === 'ready' && (
          <p className="foot-note">
            الأرقام من {data.source}: {num(data.totalCases)} حالة مصنّفة، كل موضوع في فئة واحدة.
          </p>
        )}
      </div>
    </main>
  )
}
