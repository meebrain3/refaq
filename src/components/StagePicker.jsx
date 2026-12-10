import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useJson } from '../lib/data'
import { NextIcon } from './Icons.jsx'
import AuthChip from './AuthChip.jsx'

// مقاسات بانرات المراحل في public/stages — العرض ثابت 800 في كل الصور
const BANNER = {
  '0-2': [800, 228],
  '3-5': [800, 214],
  '6-8': [800, 198],
  '9-11': [800, 195],
  '12-14': [800, 189],
  '15-18': [800, 180],
}

// الحركة: صورة WebP متحركة لكل مرحلة بتتحط جوه مستطيل الصورة جوه البانر.
// (الصور المتحركة مش بتخضع لقواعد autoplay ولا لحد الديكودر، فبتشتغل على أندرويد.)
// box = [x, y, w, h] بمقاس بانر الـ 800px (زي ما الرسّام سلّمها).
// عشان تشغّل مقطع لمرحلة: حط on: true، وحط المستطيل، وحط الملفات
// public/stages/clips/<id>-anim.webp و <id>-poster.webp — من غير أي كود جديد.
const STAGE_CLIPS = {
  '0-2': {
    on: true,
    box: [533, 31, 232, 156],
    anim: 'stages/clips/0-2-anim.webp',
    poster: 'stages/clips/0-2-poster.webp',
  },
  '3-5': {
    on: true,
    box: [535, 26, 230, 150],
    anim: 'stages/clips/3-5-anim.webp',
    poster: 'stages/clips/3-5-poster.webp',
  },
  '6-8': {
    on: true,
    box: [533, 25, 230, 137],
    anim: 'stages/clips/6-8-anim.webp',
    poster: 'stages/clips/6-8-poster.webp',
  },
  '9-11': {
    on: true,
    box: [534, 27, 232, 133],
    anim: 'stages/clips/9-11-anim.webp',
    poster: 'stages/clips/9-11-poster.webp',
  },
  '12-14': {
    on: true,
    box: [538, 25, 224, 129],
    anim: 'stages/clips/12-14-anim.webp',
    poster: 'stages/clips/12-14-poster.webp',
  },
  '15-18': {
    on: true,
    box: [536, 25, 226, 130],
    anim: 'stages/clips/15-18-anim.webp',
    poster: 'stages/clips/15-18-poster.webp',
  },
}

function boxStyle(box, banner) {
  const [x, y, w, h] = box
  const [W, H] = banner
  return {
    left: `${(x / W) * 100}%`,
    top: `${(y / H) * 100}%`,
    width: `${(w / W) * 100}%`,
    height: `${(h / H) * 100}%`,
  }
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReduced(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])
  return reduced
}

// سطر التعريف في أول الصفحة: بيتكتب حرف حرف كأن إيد بتكتبه.
const LEAD_TEXT =
  'اختار عمر الطفل، وبعدها الموقف اللي بتمر بيه. البطاقة بتقولك إيه الطبيعي في السن ده، وجمل تقولها، وإيه اللي ما تعملهوش، وخطة عملية.'

// الكتابة بتحصل مرة واحدة في الجلسة: بعد كده النص بيبان كامل على طول
const LEAD_SEEN_KEY = 'refaq.lead.seen'

function leadSeen() {
  try {
    return sessionStorage.getItem(LEAD_SEEN_KEY) === '1'
  } catch (e) {
    return false
  }
}

// الكتابة: النص كله موجود في الصفحة من أول لحظة (عشان السطور متتزحلقش
// والكارت ميترعش)، والجزء اللي لسه ما اتكتبش مخفي بـ visibility.
function useTyping(text, speed = 11, jitter = 6, delay = 400) {
  const reduced = useReducedMotion()
  const [count, setCount] = useState(() => (leadSeen() ? text.length : 0))

  useEffect(() => {
    if (reduced || leadSeen()) {
      setCount(text.length)
      return undefined
    }
    try {
      sessionStorage.setItem(LEAD_SEEN_KEY, '1')
    } catch (e) {
      /* المتصفح قافل التخزين: بنكتب عادي */
    }
    setCount(0)
    let n = 0
    let timer = 0
    const step = () => {
      const ch = text[n]
      n += 1
      setCount(n)
      if (n < text.length) {
        const breathe = ch === '،' || ch === '.' || ch === '؟' ? 110 : 0
        timer = setTimeout(step, speed + Math.random() * jitter + breathe)
      }
    }
    timer = setTimeout(step, delay)
    return () => clearTimeout(timer)
  }, [text, reduced, speed, jitter, delay])

  return count
}

function LeadCard() {
  const count = useTyping(LEAD_TEXT)
  const done = count >= LEAD_TEXT.length
  return (
    <div className="lead-card">
      <p className={done ? 'lead lead--typed' : 'lead lead--typed is-typing'} aria-hidden="true">
        <span className="lead-typed">{LEAD_TEXT.slice(0, count)}</span>
        <span className="lead-rest">{LEAD_TEXT.slice(count)}</span>
      </p>
      <p className="lead-sr">{LEAD_TEXT}</p>
    </div>
  )
}

// الصورة المتحركة بتتحط في نفس مستطيل الصورة جوه البانر.
// لو المتصفح مش قادر يعرضها، بنرجع للبوستر الثابت (الصورة الساكنة).
function StageClip({ clip, banner }) {
  const base = import.meta.env.BASE_URL
  const [failed, setFailed] = useState(false)
  return (
    <img
      className="stage-clip"
      style={boxStyle(clip.box, banner)}
      src={`${base}${failed ? clip.poster : clip.anim}`}
      alt=""
      aria-hidden="true"
      decoding="async"
      onError={() => setFailed(true)}
    />
  )
}

export default function StagePicker() {
  const { status, data, error } = useJson('index.json')
  const reducedMotion = useReducedMotion()

  return (
    <main className="screen">
      <div className="wrap">
        <div className="hero">
          <h1 className="brand">
            براعم<span className="brand-dot">.</span>
          </h1>
          <LeadCard />
        </div>

        <AuthChip />

        <h2 className="section-label">المراحل</h2>

        {status === 'loading' && <p className="hint">بيحمّل…</p>}
        {status === 'error' && <p className="hint hint--error">{error}</p>}

        {status === 'ready' && (
          <ul className="list list--stages">
            {data.stages.map((stage) => {
              const banner = BANNER[stage.id]
              const clip = STAGE_CLIPS[stage.id]
              const showClip = clip && clip.on && clip.box && !reducedMotion
              return (
                <li key={stage.id}>
                  {banner ? (
                    <Link className="stage-banner" to={`/stage/${stage.id}`} aria-label={stage.title}>
                      <img
                        src={`${import.meta.env.BASE_URL}stages/${stage.id}.webp`}
                        alt={stage.title}
                        width={banner[0]}
                        height={banner[1]}
                        decoding="async"
                      />
                      {showClip && <StageClip clip={clip} banner={banner} />}
                    </Link>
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
