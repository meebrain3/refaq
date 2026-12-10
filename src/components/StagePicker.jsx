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

// مقاطع الحركة: كل مرحلة ليها مقطع اختياري بيتحط جوه مستطيل الصورة جوه البانر.
// box = [x, y, w, h] بمقاس بانر الـ 800px (زي ما الرسّام سلّمها).
// عشان تشغّل مقطع لمرحلة: حط on: true، وحط المستطيل، وحط الملفات
// public/stages/clips/<id>.mp4 و .webm و -poster.webp — من غير أي كود جديد.
const STAGE_CLIPS = {
  '0-2': {
    on: true,
    box: [533, 31, 232, 156],
    mp4: 'stages/clips/0-2.mp4',
    webm: 'stages/clips/0-2.webm',
    poster: 'stages/clips/0-2-poster.webp',
  },
  '3-5': {
    on: true,
    box: [535, 26, 230, 150],
    mp4: 'stages/clips/3-5.mp4',
    webm: 'stages/clips/3-5.webm',
    poster: 'stages/clips/3-5-poster.webp',
  },
  '6-8': {
    on: true,
    box: [533, 25, 230, 137],
    mp4: 'stages/clips/6-8.mp4',
    webm: 'stages/clips/6-8.webm',
    poster: 'stages/clips/6-8-poster.webp',
  },
  '9-11': {
    on: true,
    box: [534, 27, 232, 133],
    mp4: 'stages/clips/9-11.mp4',
    webm: 'stages/clips/9-11.webm',
    poster: 'stages/clips/9-11-poster.webp',
  },
  '12-14': {
    on: true,
    box: [538, 25, 224, 129],
    mp4: 'stages/clips/12-14.mp4',
    webm: 'stages/clips/12-14.webm',
    poster: 'stages/clips/12-14-poster.webp',
  },
  '15-18': {
    on: true,
    box: [536, 25, 226, 130],
    mp4: 'stages/clips/15-18.mp4',
    webm: 'stages/clips/15-18.webm',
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

// بعض أجهزة الموبايل (أندرويد) بتسمح بفيديو واحد شغال في نفس الوقت.
// فلو مقطع اتأخر ومشتغلش، بنقفل الباقي ونجرّبه لوحده بدل ما يفضل واقف على البوستر.
const clipRegistry = new Set()

// المقطع بيشتغل بس وهو ظاهر في الشاشة، وبيقف لما يخرج منها أو التاب يتقفل.
// على أندرويد التشغيل التلقائي بيرفض كتير، فبنحاول تاني عند أول لمسة أو سكرول.
function StageClip({ clip, banner }) {
  const ref = useRef(null)

  useEffect(() => {
    const video = ref.current
    if (!video) return
    let stopped = false
    let armed = false
    const offs = []
    const gestureOffs = []
    const on = (target, type, fn, opts) => {
      target.addEventListener(type, fn, opts)
      offs.push(() => target.removeEventListener(type, fn, opts))
    }

    // muted/autoplay/playsinline كـ attributes في الـDOM نفسه، مش props بس —
    // أندرويد بيعتمد عليهم قبل ما يسمح بالتشغيل التلقائي
    video.setAttribute('muted', '')
    video.setAttribute('autoplay', '')
    video.setAttribute('playsinline', '')
    video.setAttribute('webkit-playsinline', '')
    video.setAttribute('preload', 'metadata')
    video.removeAttribute('controls')
    video.muted = true
    video.defaultMuted = true
    video.controls = false
    video.loop = true

    const armGesture = () => {
      if (armed) return
      armed = true
      const retry = () => {
        gestureOffs.splice(0).forEach((off) => off())
        armed = false
        play()
      }
      const opts = { once: true, passive: true }
      ;[
        ['pointerdown', retry, opts],
        ['touchstart', retry, opts],
        ['scroll', retry, opts],
      ].forEach(([type, fn, o]) => {
        document.addEventListener(type, fn, o)
        gestureOffs.push(() => document.removeEventListener(type, fn, o))
      })
    }

    // لو المتصفح مش قادر يشغّل أكتر من مقطع، المقطع ده بيفضل واقف على البوستر —
    // بنقفل الباقي ونجرّبه لوحده
    function watchForStall() {
      window.setTimeout(() => {
        if (stopped) return
        if (video.paused || video.readyState < 2) {
          clipRegistry.forEach((v) => {
            if (v !== video) v.pause()
          })
          play()
        }
      }, 800)
    }

    function play() {
      if (stopped) return
      const p = video.play()
      if (p && p.catch) {
        // مرفوض: البوستر بيفضل ظاهر زي ما هو، وأول لمسة/سكرول بيحاول تاني
        p.catch(armGesture)
      }
    }

    clipRegistry.add(video)
    let io = null
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              play()
              watchForStall()
            } else {
              video.pause()
            }
          })
        },
        { threshold: 0.25 }
      )
      io.observe(video)
    } else {
      play()
    }

    on(video, 'loadeddata', play)
    on(video, 'canplay', play)
    on(document, 'visibilitychange', () => {
      if (document.hidden) video.pause()
      else play()
    })

    return () => {
      stopped = true
      clipRegistry.delete(video)
      if (io) io.disconnect()
      offs.splice(0).forEach((off) => off())
      gestureOffs.splice(0).forEach((off) => off())
      video.pause()
    }
  }, [])

  const base = import.meta.env.BASE_URL
  return (
    <video
      ref={ref}
      className="stage-clip"
      style={boxStyle(clip.box, banner)}
      poster={`${base}${clip.poster}`}
      preload="metadata"
      muted
      autoPlay
      loop
      playsInline
      aria-hidden="true"
      tabIndex={-1}
    >
      <source src={`${base}${clip.mp4}`} type="video/mp4" />
      <source src={`${base}${clip.webm}`} type="video/webm" />
    </video>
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
