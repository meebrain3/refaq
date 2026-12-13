import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useJson } from '../lib/data'
import { useSiteContent } from '../lib/siteContent'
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

// كارت الترحيب في أول الصفحة: صورة التصميم اللي صاحب المشروع بعتها،
// والنص اللي على الكارت بيتكتب حرف حرف فوق الصورة (النص الأصلي في الصورة
// متمسوح، فالمكتوب هو اللي بيبان). الكتابة بتحصل مرة واحدة في الجلسة.
const LEAD_TITLE = 'دليل بسيط للأهل:'

// كل سطر: أجزاء بلونها، زي تصميم الكارت بالظبط
const LEAD_LINES = [
  [['اختار ', 'ink'], ['عمر طفلك،', 'rose']],
  [['والموقف ', 'violet'], ['اللي بتمر بيه،', 'ink']],
  [['وخد ', 'ink'], ['خطة عملية ', 'gold'], ['بهدوء.', 'ink']],
]

const LEAD_PARTS = (() => {
  const parts = []
  let at = 0
  const push = (text, tone, line) => {
    parts.push({ text, tone, line, start: at })
    at += text.length
  }
  push(LEAD_TITLE, 'ink', 0)
  LEAD_LINES.forEach((line, i) => {
    line.forEach(([text, tone]) => push(text, tone, i + 1))
  })
  return { parts, total: at }
})()

// الكتابة بتحصل مرة واحدة في الجلسة: بعد كده النص بيبان كامل على طول
const LEAD_SEEN_KEY = 'refaq.lead.seen'

function leadSeen() {
  try {
    return sessionStorage.getItem(LEAD_SEEN_KEY) === '1'
  } catch (e) {
    return false
  }
}

// مدة كل حرف: سرعة هادية + وقفة صغيرة عند علامات الترقيم وآخر كل سطر
function charDelay(text, i) {
  const ch = text[i]
  const base = 34 + Math.random() * 16
  if (i === text.length - 1) return base + 300
  if (ch === '،' || ch === '.' || ch === ':') return base + 150
  return base
}

// النص كله موجود في الصفحة من أول لحظة (عشان الكارت ميترعش)، والجزء اللي
// لسه ما اتكتبش مخفي بـ visibility.
function useTyping(count) {
  const reduced = useReducedMotion()
  const [typed, setTyped] = useState(() => (leadSeen() ? count : 0))

  useEffect(() => {
    if (reduced || leadSeen()) {
      setTyped(count)
      return undefined
    }
    try {
      sessionStorage.setItem(LEAD_SEEN_KEY, '1')
    } catch (e) {
      /* المتصفح قافل التخزين: بنكتب عادي */
    }
    setTyped(0)
    let n = 0
    let timer = 0
    const step = () => {
      const part = LEAD_PARTS.parts.find((p) => n < p.start + p.text.length) || null
      n += 1
      setTyped(n)
      if (part && n < count) {
        timer = setTimeout(step, charDelay(part.text, n - 1 - part.start))
      }
    }
    timer = setTimeout(step, 420)
    return () => clearTimeout(timer)
  }, [count, reduced])

  return typed
}

function LeadCard() {
  const typed = useTyping(LEAD_PARTS.total)
  const base = import.meta.env.BASE_URL
  const done = typed >= LEAD_PARTS.total
  const lines = [0, 1, 2, 3].map((line) => {
    const parts = LEAD_PARTS.parts.filter((p) => p.line === line)
    return { line, parts, from: parts[0].start, to: parts[0].start + parts.reduce((n, p) => n + p.text.length, 0) }
  })
  const typingLine = lines.find((l) => typed >= l.from && typed < l.to)

  return (
    <div className="lead-art">
      <img
        className="lead-art__img"
        src={`${base}hero/lead-card.webp`}
        alt=""
        aria-hidden="true"
        width="1460"
        height="950"
        decoding="async"
      />
      <div className="lead-art__text" aria-hidden="true">
        {lines.map(({ line, parts, from }) => (
          <p key={line} className={`lead-line lead-line--${line}`}>
            {parts.map((p) => {
              const shown = Math.max(0, Math.min(p.text.length, typed - p.start))
              const isTypingHere = typingLine && typingLine.line === line && shown > 0 && shown < p.text.length
              return (
                <span key={p.start} className={`lead-tone-${p.tone}`}>
                  {p.text.slice(0, shown)}
                  {isTypingHere && <span className="lead-caret" />}
                  <span className="lead-rest">{p.text.slice(shown)}</span>
                </span>
              )
            })}
            {!done && typingLine && typingLine.line === line && typed === from && <span className="lead-caret" />}
          </p>
        ))}
      </div>
      <img
        className={`lead-squiggle${typed > LEAD_TITLE.length ? ' lead-squiggle--on' : ''}`}
        src={`${base}hero/lead-squiggle.png`}
        alt=""
        aria-hidden="true"
        width="207"
        height="21"
        decoding="async"
      />
      <p className="lead-sr">{`${LEAD_TITLE} ${LEAD_LINES.map((l) => l.map(([t]) => t).join('')).join(' ')}`}</p>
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
  const { content: pageContent } = useSiteContent('home', {})
  const reducedMotion = useReducedMotion()

  return (
    <main className="screen">
      <div className="wrap">
        <div className="hero">
          <LeadCard />
        </div>

        <AuthChip />

        <h2 className="section-label section-label--lg">المراحل</h2>
        {pageContent.intro && <p className="body-text">{pageContent.intro}</p>}

        {status === 'loading' && <p className="hint">بيحمّل…</p>}
        {status === 'error' && <p className="hint hint--error">{error}</p>}

        {status === 'ready' && (
          <ul className="list list--stages">
            {data.stages.map((stage) => {
              const stageTitle = stage.title
              const banner = BANNER[stage.id]
              const clip = STAGE_CLIPS[stage.id]
              const showClip = clip && clip.on && clip.box && !reducedMotion
              return (
                <li key={stage.id}>
                  {banner ? (
                    <Link className="stage-banner" to={`/stage/${stage.id}`} aria-label={stageTitle}>
                      <img
                        src={`${import.meta.env.BASE_URL}stages/${stage.id}.webp`}
                        alt={stageTitle}
                        width={banner[0]}
                        height={banner[1]}
                        decoding="async"
                      />
                      {showClip && <StageClip clip={clip} banner={banner} />}
                    </Link>
                  ) : (
                    <Link className="stage-card" to={`/stage/${stage.id}`}>
                      <span className="stage-body">
                        <span className="stage-title">{stageTitle}</span>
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
