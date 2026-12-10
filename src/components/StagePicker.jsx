import { Link } from 'react-router-dom'
import { useJson } from '../lib/data'
import { NextIcon } from './Icons.jsx'
import StageModel from './StageModel.jsx'
import AuthChip from './AuthChip.jsx'

// مقاسات بانرات المراحل في public/stages — العرض ثابت 800 في كل الصور
const MODEL = {
  '0-2': 'models/stage-0-2.glb',
  '3-5': 'models/stage-3-5.glb',
}

const BANNER = {
  '0-2': [800, 228],
  '3-5': [800, 214],
  '6-8': [800, 198],
  '9-11': [800, 195],
  '12-14': [800, 189],
  '15-18': [800, 180],
}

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
          <ul className="list list--stages">
            {data.stages.map((stage) => {
              const banner = BANNER[stage.id]
              const model = MODEL[stage.id]
              return (
                <li key={stage.id} className={model ? 'stage-row' : undefined}>
                  {banner ? (
                    <>
                      <Link className="stage-banner" to={`/stage/${stage.id}`} aria-label={stage.title}>
                        <img
                          src={`${import.meta.env.BASE_URL}stages/${stage.id}.webp`}
                          alt={stage.title}
                          width={banner[0]}
                          height={banner[1]}
                          decoding="async"
                        />
                      </Link>
                      {model && <StageModel src={`${import.meta.env.BASE_URL}${model}`} />}
                    </>
                  ) : (
                    <Link className="stage-card" to={`/stage/${stage.id}`}>
                      <span className="stage-body">
                        <span className="stage-title">{stage.title}</span>
                      </span>
                      <span className="chev">
                        <NextIcon />
                      </span>
                    </Link>
                  )}
                </li>
              )
            })}
          </ul>
        )}

      </div>
    </main>
  )
}
