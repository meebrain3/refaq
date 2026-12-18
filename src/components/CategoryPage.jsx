import { useEffect, useMemo, useRef, useState } from 'react'
import { CheckIcon, CrossIcon } from './Icons.jsx'
import TopBar from './TopBar.jsx'
import { askAssistant, buildCategoryContext, generateNextLesson, generateStageScenario } from '../lib/assistant'
import { buildPendingCategoryContent, loadCategoryContent } from '../lib/categoryContent'
import './FoodWeight.css'
import './CategoryPage.css'

// نفس شكل صفحة «الأكل والوزن» على باقي فئات المرحلة: تبويبات + محتوى الفئة + مساعد.
// المحتوى نفسه بييجي من /data/assistant/<stage>/<slug>.json، والمساعد بيرد من نفس المحتوى.

const TABS = [
  ['home', 'الرئيسية'],
  ['lessons', 'الدروس'],
  ['scenarios', 'المحاكاة'],
  ['tracker', 'النمو'],
  ['assistant', 'المساعد']
]

const LEVELS = [
  { id: 1, label: 'أحسن' },
  { id: 2, label: 'زي ما هو' },
  { id: 3, label: 'أصعب' }
]

function readLocal(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function writeLocal(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* التخزين مقفول في المتصفح */
  }
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    if (!window.matchMedia) return
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReduced(mq.matches)
    const onChange = () => setReduced(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return reduced
}

function TypedText({ text, animate }) {
  const reduced = usePrefersReducedMotion()
  const [shown, setShown] = useState(animate && !reduced ? 0 : text.length)

  useEffect(() => {
    if (!animate || reduced) {
      setShown(text.length)
      return
    }
    setShown(0)
    let i = 0
    const id = setInterval(() => {
      i += 3
      if (i >= text.length) {
        setShown(text.length)
        clearInterval(id)
      } else {
        setShown(i)
      }
    }, 16)
    return () => clearInterval(id)
  }, [text, animate, reduced])

  return (
    <span>
      {text.slice(0, shown)}
      {shown < text.length && <span className="fw-caret" aria-hidden="true" />}
    </span>
  )
}

function AgeChips({ ages, value, onChange }) {
  return (
    <div className="fw-ages" role="tablist" aria-label="سن الطفل">
      {ages.map((age) => (
        <button
          key={age.id}
          type="button"
          role="tab"
          aria-selected={value === age.id}
          className={`fw-age${value === age.id ? ' is-active' : ''}`}
          onClick={() => onChange(age.id)}
        >
          {age.label}
        </button>
      ))}
    </div>
  )
}

function LessonBody({ lesson, age, done, onDone }) {
  const keys = Object.keys(lesson.content || {})
  const band = lesson.content[age] || lesson.content[keys[0]]
  if (!band) return null
  return (
    <section className="fw-panel">
      <div className="fw-lesson-head">
        <span className="fw-lesson-icon" aria-hidden="true">{lesson.icon}</span>
        <div>
          <h2 className="fw-lesson-title">{lesson.title}</h2>
          <p className="fw-lesson-intro">{lesson.intro}</p>
        </div>
      </div>
      {lesson.generated && <p className="fw-hint">مسودة مولّدة آليًا لهذا التخصص والعمر؛ راجعيها قبل تطبيقها، ولا تغني عن المختص.</p>}

      <h3 className="fw-label">الخلفية بسرعة</h3>
      <p className="fw-text">{band.science}</p>

      <h3 className="fw-label">شكله في السن ده</h3>
      <p className="fw-text">{band.behavior}</p>

      <h3 className="fw-label">خطوات عملية</h3>
      <ol className="fw-steps">
        {(band.actions || []).map((action) => (
          <li key={action} className="fw-step">
            <span className="fw-tick"><CheckIcon /></span>
            <span>{action}</span>
          </li>
        ))}
      </ol>

      <div className="fw-say">
        <span className="fw-say-label">جملة تقولها</span>
        <p>{band.words}</p>
      </div>

      <h3 className="fw-label fw-label--warn">ما تعملهوش</h3>
      <ul className="fw-avoid">
        {(band.avoid || []).map((item) => (
          <li key={item} className="fw-avoid-item">
            <span className="fw-cross"><CrossIcon /></span>
            <span>{item}</span>
          </li>
        ))}
      </ul>

      <button
        type="button"
        className={`fw-done${done ? ' is-done' : ''}`}
        onClick={onDone}
        disabled={done}
      >
        {done ? 'خلصتي الدرس ده' : 'خلصت الدرس'}
      </button>
    </section>
  )
}

function AssistantChat({ stage, category, age, ageLabel, suggestions, data, needsReview }) {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const listRef = useRef(null)

  useEffect(() => {
    const node = listRef.current
    if (node) node.scrollTop = node.scrollHeight
  }, [messages, busy])

  async function send(question) {
    const text = String(question || '').trim()
    if (!text || busy) return
    setError(null)
    setBusy(true)
    setMessages((old) => [...old, { id: `q-${Date.now()}`, role: 'user', text }])
    setInput('')
    try {
      const categoryContext = buildCategoryContext({ stage, category, age, data })
      const reply = await askAssistant({ stage, category, age, question: text, categoryContext })
      setMessages((old) => [
        ...old,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          kind: reply.kind,
          sources: Array.isArray(reply.sources) ? reply.sources : [],
          text: reply.answer || 'مفيش رد واضح، جربي تسألي بطريقة تانية.',
          animate: true
        }
      ])
    } catch (err) {
      setError(err.message || 'الرد ما وصلش، جربي تاني.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="fw-panel fw-chat">
      <div className="fw-chat-head">
        <div>
          <h2 className="fw-lesson-title">اسألي المساعد</h2>
          <p className="fw-lesson-intro">
            {needsReview
              ? `دليل «${category}» قيد الإعداد أو المراجعة؛ سيستخدم المساعد سياق المرحلة والمصادر العامة المتاحة، من غير ادعاء أنها خاصة بالتخصص.`
              : `بيرد من محتوى «${category}» لمرحلة ${ageLabel}. مش بديل عن دكتور الأطفال.`}
          </p>
        </div>
        <span className="fw-ai-badge">تجربة</span>
      </div>

      <div className="fw-chat-list" ref={listRef}>
        {messages.length === 0 && (
          <div className="fw-chat-empty">
            <p>اكتبي الموقف اللي بتمر بيه، وهنرجعلك بخطة عملية قصيرة.</p>
            <div className="fw-suggest">
              {(suggestions || []).map((s) => (
                <button key={s} type="button" className="fw-chip" onClick={() => send(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((message) => (
          <div
            key={message.id}
            className={`fw-bubble fw-bubble--${message.role}${message.kind === 'doctor' || message.kind === 'crisis' ? ' is-doctor' : ''}`}
          >
            {message.kind === 'doctor' && <span className="fw-bubble-tag">محتاج دكتور</span>}
            {message.kind === 'crisis' && <span className="fw-bubble-tag">مساعدة فورية</span>}
            <p>
              <TypedText text={message.text} animate={Boolean(message.animate)} />
            </p>
            {message.role === 'assistant' && message.sources?.length > 0 && (
              <p className="fw-chat-note">
                المصادر: {message.sources.map((source) => {
                  const scope = source.sourceScope === 'specialty-category'
                    ? 'تصنيف عام قريب'
                    : source.kind === 'book'
                      ? 'مرجع عام غير موسوم'
                      : 'مطابقة عامة بالنص'
                  return `${source.title || 'مصدر'} (${scope})`
                }).join(' · ')}
              </p>
            )}
          </div>
        ))}

        {busy && (
          <div className="fw-bubble fw-bubble--assistant fw-bubble--typing">
            <span className="fw-dot" />
            <span className="fw-dot" />
            <span className="fw-dot" />
          </div>
        )}

        {error && <p className="fw-chat-error">{error}</p>}
      </div>

      <form
        className="fw-chat-form"
        onSubmit={(event) => {
          event.preventDefault()
          send(input)
        }}
      >
        <input
          className="fw-chat-input"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="اكتبي سؤالك هنا"
          maxLength={600}
          aria-label="سؤالك للمساعد"
        />
        <button type="submit" className="fw-send" disabled={busy || !input.trim()}>
          ابعت
        </button>
      </form>

      <p className="fw-chat-note">
        المساعد مش بيدي تشخيص ولا دوا. لو السؤال طبي بيحوّلك لدكتور أطفال.
      </p>
    </section>
  )
}

function GrowthMeasurements({ entries, onAdd, onDelete }) {
  const [form, setForm] = useState({ date: new Date().toISOString().slice(0, 10), weight: '', height: '' })
  const [note, setNote] = useState('')
  const sorted = [...entries].sort((a, b) => String(b.date).localeCompare(String(a.date)))

  function submit(event) {
    event.preventDefault()
    const weight = Number(form.weight)
    const height = Number(form.height)
    if (!form.date || !Number.isFinite(weight) || !Number.isFinite(height) || weight <= 0 || weight > 250 || height <= 0 || height > 230) {
      setNote('راجعي التاريخ والوزن والطول قبل الحفظ.')
      return
    }
    setNote('')
    onAdd({ id: Date.now(), date: form.date, weight, height })
    setForm({ date: new Date().toISOString().slice(0, 10), weight: '', height: '' })
  }

  return (
    <>
      <section className="fw-panel">
        <h2 className="fw-label">قياسات النمو</h2>
        <p className="fw-text">احفظي الطول والوزن لمتابعة السجل عبر الوقت. التطبيق لا يحسب منحنيات معيارية ولا يشخّص؛ اعرضي القياسات على طبيب الطفل.</p>
        <form className="fw-form" onSubmit={submit}>
          <label className="fw-field">
            <span>التاريخ</span>
            <input type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} />
          </label>
          <label className="fw-field">
            <span>الوزن (كجم)</span>
            <input type="number" inputMode="decimal" step="0.1" min="0.1" max="250" value={form.weight} onChange={(event) => setForm({ ...form, weight: event.target.value })} />
          </label>
          <label className="fw-field">
            <span>الطول (سم)</span>
            <input type="number" inputMode="decimal" step="0.1" min="1" max="230" value={form.height} onChange={(event) => setForm({ ...form, height: event.target.value })} />
          </label>
          <button type="submit" className="fw-hero-btn">احفظي القياس</button>
        </form>
        {note && <p className="fw-hint fw-hint--error">{note}</p>}
      </section>
      <section className="fw-panel">
        <h2 className="fw-label">القياسات المحفوظة</h2>
        {sorted.length === 0 ? (
          <p className="fw-text">لسه مفيش قياسات محفوظة على هذا الجهاز.</p>
        ) : (
          <ul className="fw-growth-list">
            {sorted.map((entry) => (
              <li key={entry.id} className="fw-growth-row">
                <span className="fw-growth-date">{entry.date}</span>
                <span className="fw-growth-values">{entry.weight} كجم · {entry.height} سم</span>
                <button type="button" className="fw-growth-del" onClick={() => onDelete(entry.id)} aria-label="حذف القياس">حذف</button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}

function Tracker({ entries, onAdd, onDelete }) {
  const [form, setForm] = useState({ date: new Date().toISOString().slice(0, 10), level: 2, note: '' })
  const [note, setNote] = useState(null)

  const days = useMemo(() => {
    const out = []
    const today = new Date()
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(today)
      d.setDate(today.getDate() - i)
      const key = d.toISOString().slice(0, 10)
      const dayEntries = entries.filter((entry) => entry.date === key)
      out.push({
        key,
        count: dayEntries.length,
        level: dayEntries.length ? dayEntries[dayEntries.length - 1].level : null
      })
    }
    return out
  }, [entries])

  const max = Math.max(1, ...days.map((day) => day.count))

  function submit(event) {
    event.preventDefault()
    if (!form.date) {
      setNote('اختاري التاريخ الأول.')
      return
    }
    if (form.note.length > 400) {
      setNote('الملاحظة طويلة، اختصريها شوية.')
      return
    }
    setNote(null)
    onAdd({ id: Date.now(), date: form.date, level: Number(form.level), note: form.note.trim() })
    setForm({ date: new Date().toISOString().slice(0, 10), level: 2, note: '' })
  }

  const sorted = [...entries].sort((a, b) => String(b.date).localeCompare(String(a.date)))

  return (
    <>
      <section className="fw-panel">
        <h2 className="fw-label">سجلي ملاحظة</h2>
        <p className="fw-text cp-note">
          الملاحظة اليومية بتوريك المسار مع الوقت. الملاحظة الواحدة مش تشخيص، والمهم التغيير على أسبوعين.
        </p>
        <form className="fw-form" onSubmit={submit}>
          <label className="fw-field">
            <span>التاريخ</span>
            <input
              type="date"
              value={form.date}
              onChange={(event) => setForm({ ...form, date: event.target.value })}
            />
          </label>
          <div className="fw-field">
            <span>اليوم كان إيه؟</span>
            <div className="cp-levels">
              {LEVELS.map((level) => (
                <button
                  key={level.id}
                  type="button"
                  className={`cp-level${Number(form.level) === level.id ? ' is-active' : ''}`}
                  onClick={() => setForm({ ...form, level: level.id })}
                >
                  {level.label}
                </button>
              ))}
            </div>
          </div>
          <label className="fw-field">
            <span>ملاحظة قصيرة (اختياري)</span>
            <input
              type="text"
              value={form.note}
              maxLength={400}
              placeholder="مثال: نام من ٨ لـ ١١ وبعدها صحى مرتين"
              onChange={(event) => setForm({ ...form, note: event.target.value })}
            />
          </label>
          <button type="submit" className="fw-hero-btn">احفظي الملاحظة</button>
        </form>
        {note && <p className="fw-hint fw-hint--error">{note}</p>}
      </section>

      <section className="fw-panel">
        <h2 className="fw-label">آخر ٧ أيام</h2>
        <div className="fw-chart" role="img" aria-label="عدد الملاحظات في آخر سبعة أيام">
          {days.map((day) => (
            <span
              key={day.key}
              className={`fw-bar${day.level === 3 ? ' is-hard' : day.level === 1 ? ' is-good' : ''}`}
              style={{ height: `${Math.max(8, (day.count / max) * 100)}%` }}
            >
              {day.count > 0 && <span className="fw-bar-value">{day.count}</span>}
            </span>
          ))}
        </div>
        <p className="fw-chart-note">
          العمود بيمثل اليوم، والرقم عدد الملاحظات. لو الأصعب زاد أسبوعين ورا بعض، اعرضي السجل على دكتور الطفل.
        </p>
      </section>

      <section className="fw-panel">
        <h2 className="fw-label">الملاحظات المحفوظة</h2>
        {sorted.length === 0 ? (
          <p className="fw-text">لسه مفيش ملاحظات. أول ملاحظة هي بداية المتابعة.</p>
        ) : (
          <ul className="fw-growth-list">
            {sorted.map((entry) => (
              <li key={entry.id} className="fw-growth-row">
                <span className="fw-growth-date">{entry.date}</span>
                <span className="fw-growth-values">
                  {(LEVELS.find((l) => l.id === entry.level) || LEVELS[1]).label}
                  {entry.note ? ` · ${entry.note}` : ''}
                </span>
                <button
                  type="button"
                  className="fw-growth-del"
                  onClick={() => onDelete(entry.id)}
                  aria-label="حذف الملاحظة"
                >
                  حذف
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}

export default function CategoryPage({ stageId, slug, category, stageTitle, initialTab, initialContent }) {
  const storagePrefix = stageId === '0-2' ? `baraem-cat-${slug}` : `baraem-cat-${stageId}-${slug}`
  const [status, setStatus] = useState('loading')
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [tab, setTab] = useState(() => (['home', 'lessons', 'scenarios', 'tracker', 'assistant'].includes(initialTab) ? initialTab : 'home'))
  const [age, setAge] = useState(() => readLocal(`${storagePrefix}-age`, '0-6'))
  const [lessonId, setLessonId] = useState(null)
  const [completed, setCompleted] = useState(() => readLocal(`${storagePrefix}-done`, []))
  const [log, setLog] = useState(() => readLocal(`${storagePrefix}-log`, []))
  const [growth, setGrowth] = useState(() => readLocal(`${storagePrefix}-growth`, []))
  const [growthForPrefix, setGrowthForPrefix] = useState(storagePrefix)
  const [scenarioIndex, setScenarioIndex] = useState(0)
  const [generatedScenario, setGeneratedScenario] = useState(null)
  const [scenarioFallback, setScenarioFallback] = useState(false)
  const [scenarioAnswer, setScenarioAnswer] = useState(null)
  const [scenarioSources, setScenarioSources] = useState([])
  const [scenarioNotice, setScenarioNotice] = useState('')
  const [scenarioError, setScenarioError] = useState('')
  const [generatingScenario, setGeneratingScenario] = useState(false)
  const [generatedByAge, setGeneratedByAge] = useState(() => readLocal(`${storagePrefix}-ai-lessons`, {}))
  const [generatedForPrefix, setGeneratedForPrefix] = useState(storagePrefix)
  const [generatingLesson, setGeneratingLesson] = useState(false)
  const [lessonError, setLessonError] = useState('')

  useEffect(() => {
    setGeneratedScenario(null)
    setScenarioFallback(false)
    setScenarioAnswer(null)
    setScenarioSources([])
    setScenarioNotice('')
    setScenarioError('')
    setScenarioIndex(0)
  }, [age, stageId, slug])

  useEffect(() => {
    let alive = true
    if (initialContent && typeof initialContent === 'object' && !Array.isArray(initialContent)) {
      setData(initialContent)
      if (Array.isArray(initialContent.ages) && initialContent.ages[0]) {
        setAge((old) => (initialContent.ages.some((item) => item.id === old) ? old : initialContent.ages[0].id))
      }
      setStatus('ready')
      return () => {
        alive = false
      }
    }
    loadCategoryContent(stageId, slug)
      .then((content) => {
        if (!alive) return
        setData(content)
        if (content.ages && content.ages[0]) setAge((old) => (content.ages.some((a) => a.id === old) ? old : content.ages[0].id))
        setStatus('ready')
      })
      .catch((err) => {
        if (!alive) return
        if (err.status === 404 && stageId !== '0-2') {
          const pending = buildPendingCategoryContent(stageId, category, stageTitle)
          setData(pending)
          if (pending.ages[0]) setAge((old) => (pending.ages.some((item) => item.id === old) ? old : pending.ages[0].id))
          setStatus('ready')
          return
        }
        setError(err.message || 'المحتوى ما وصلش')
        setStatus('error')
      })
    return () => {
      alive = false
    }
  }, [stageId, slug, initialContent, category, stageTitle])

  useEffect(() => writeLocal(`${storagePrefix}-age`, age), [storagePrefix, age])
  useEffect(() => writeLocal(`${storagePrefix}-done`, completed), [storagePrefix, completed])
  useEffect(() => writeLocal(`${storagePrefix}-log`, log), [storagePrefix, log])
  useEffect(() => {
    setGrowth(readLocal(`${storagePrefix}-growth`, []))
    setGrowthForPrefix(storagePrefix)
  }, [storagePrefix])
  useEffect(() => {
    if (growthForPrefix === storagePrefix) writeLocal(`${storagePrefix}-growth`, growth)
  }, [storagePrefix, growthForPrefix, growth])
  useEffect(() => {
    setGeneratedByAge(readLocal(`${storagePrefix}-ai-lessons`, {}))
    setGeneratedForPrefix(storagePrefix)
  }, [storagePrefix])
  useEffect(() => {
    if (generatedForPrefix === storagePrefix) writeLocal(`${storagePrefix}-ai-lessons`, generatedByAge)
  }, [storagePrefix, generatedForPrefix, generatedByAge])

  const ages = data?.ages || []
  const baseLessons = data?.lessons || []
  const generatedLessons = generatedByAge[age] || []
  const lessons = [...baseLessons, ...generatedLessons]
  const staticScenarios = data?.scenarios || []
  const ageLabel = (ages.find((a) => a.id === age) || {}).label || ''
  const ageTitle = (ages.find((a) => a.id === age) || {}).title || ''
  const currentLesson = lessons.find((lesson) => lesson.id === lessonId) || null
  const progress = lessons.length ? Math.round((completed.length / lessons.length) * 100) : 0
  const scenario = generatedScenario || (scenarioFallback ? staticScenarios[scenarioIndex % (staticScenarios.length || 1)] : null)
  const assistantNeedsReview = ['pending', 'review-required'].includes(data?.editorialStatus)
    || ['pending', 'review-required'].includes(data?.assistantStatus)

  async function generateScenario() {
    if (generatingScenario) return
    setGeneratingScenario(true)
    setScenarioError('')
    setScenarioNotice('')
    setScenarioFallback(false)
    try {
      const result = await generateStageScenario({
        stage: stageId,
        category,
        age: ageLabel || age,
        question: 'موقف عملي واختيارات مناسبة للعمر والفئة'
      })
      if (result.kind === 'scenario' && result.scenario) {
        setGeneratedScenario(result.scenario)
        setScenarioFallback(false)
        setScenarioSources(Array.isArray(result.sources) ? result.sources : [])
        setScenarioAnswer(null)
      } else {
        setGeneratedScenario(null)
        setScenarioFallback(false)
        setScenarioAnswer(null)
        setScenarioSources([])
        setScenarioNotice(result.answer || 'المحتوى المتاح لا يكفي لإعداد موقف موثوق لهذه الفئة.')
      }
    } catch (err) {
      setGeneratedScenario(null)
      setScenarioSources([])
      setScenarioAnswer(null)
      if (staticScenarios.length) {
        setScenarioFallback(true)
        setScenarioNotice('تعذر الاتصال بالخدمة. نعرض موقفًا ثابتًا كبديل.')
      } else {
        setScenarioError(err.message || 'تعذر إعداد الموقف التدريبي.')
      }
    } finally {
      setGeneratingScenario(false)
    }
  }

  async function generateLesson() {
    if (generatingLesson) return
    setGeneratingLesson(true)
    setLessonError('')
    try {
      const categoryContext = buildCategoryContext({ stage: stageId, category, age, data })
      const result = await generateNextLesson({ stage: stageId, category, age, categoryContext, lessonIndex: lessons.length + 1, previousLessons: lessons.map((lesson) => lesson.title) })
      const lesson = { ...result.lesson, id: `generated-${age}-${Date.now()}`, generated: true }
      setGeneratedByAge((old) => ({ ...old, [age]: [...(old[age] || []), lesson] }))
      setLessonId(lesson.id)
    } catch (err) {
      setLessonError(err.message || 'تعذر توليد الدرس التالي.')
    } finally {
      setGeneratingLesson(false)
    }
  }

  return (
    <main className="screen">
      <TopBar back={`/stage/${stageId}`} title={stageTitle || 'من الولادة إلى سنتين'} />

      <div className="wrap fw-wrap">
        <div className="fw-head">
          <p className="fw-kicker">{stageTitle || 'من الولادة إلى سنتين'}</p>
          <h1 className="fw-title">{category}</h1>
          <p className="fw-sub">{data?.description || 'محتوى الفئة مع مساعد ذكي بيرد من نفس المحتوى. اختاري سن الطفل الأول.'}</p>
        </div>

        {status === 'loading' && <p className="fw-hint">بيحمّل المحتوى…</p>}
        {status === 'error' && <p className="fw-hint fw-hint--error">{error}</p>}

        {status === 'ready' && (
          <>
            <AgeChips ages={ages} value={age} onChange={setAge} />

            <nav className="fw-tabs" aria-label="أقسام الفئة">
              {TABS.map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  className={`fw-tab${tab === key ? ' is-active' : ''}`}
                  onClick={() => {
                    setTab(key)
                    if (key !== 'lessons') setLessonId(null)
                  }}
                >
                  {label}
                </button>
              ))}
            </nav>

            {tab === 'home' && (
              <>
                {data.editorialStatus === 'pending' && (
                  <section className="fw-panel cp-doctor">
                    <h2 className="fw-label fw-label--warn">المحتوى التفصيلي قيد الإعداد</h2>
                    <p className="fw-text">لن نعرض نصائح عامة على أنها إرشادات متخصصة. يجري إعداد دليل مناسب للعمر والفئة ومراجعته قبل نشره.</p>
                  </section>
                )}
                {data.editorialStatus === 'review-required' && (
                  <section className="fw-panel cp-doctor">
                    <h2 className="fw-label fw-label--warn">المحتوى بانتظار المراجعة</h2>
                    <p className="fw-text">{data.reviewNote || 'تُعرض الدروس كما وردت في الملف المرفق، وتحتاج إلى مراجعة تحريرية ومصادر قبل تفعيل المساعد التخصصي.'}</p>
                  </section>
                )}

                <section className="fw-panel fw-hero">
                  <p className="fw-hero-kicker">{ageLabel}</p>
                  <h2 className="fw-hero-title">{ageTitle}</h2>
                  <p className="fw-hero-text">
                    {data.homeIntro || `اسألي المساعد عن أي موقف في «${category}»، وهيرجعلك بخطة عملية من محتوى المرحلة دي.`}
                  </p>
                  <button type="button" className="fw-hero-btn" onClick={() => setTab('assistant')}>
                    اسألي المساعد
                  </button>
                </section>

                <section className="fw-panel">
                  <div className="fw-progress-head">
                    <h2 className="fw-label">{lessons.length ? 'تقدمك في الدروس' : 'دروس هذه الفئة'}</h2>
                    <span className="fw-progress-num">{lessons.length ? `${completed.length} من ${lessons.length}` : 'قيد الإعداد'}</span>
                  </div>
                  <div className="fw-progress">
                    <span style={{ width: `${progress}%` }} />
                  </div>
                  <button type="button" className="fw-link" onClick={() => setTab('lessons')}>
                    افتحي الدروس
                  </button>
                </section>

                {Array.isArray(data.quickTips) && data.quickTips.length > 0 && (
                  <section className="fw-panel">
                    <h2 className="fw-label">أفكار سريعة</h2>
                    <ul className="cp-tips">
                      {data.quickTips.map((tip) => (
                        <li key={tip} className="cp-tip">
                          <span className="fw-tick"><CheckIcon /></span>
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                {Array.isArray(data.doctorWhen) && data.doctorWhen.length > 0 && (
                  <section className="fw-panel cp-doctor">
                    <h2 className="fw-label fw-label--warn">امتى تشوف دكتور</h2>
                    <ul className="fw-avoid">
                      {data.doctorWhen.map((item) => (
                        <li key={item} className="fw-avoid-item">
                          <span className="fw-cross"><CrossIcon /></span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                    <p className="cp-doctor-note">
                      الكلام ده معلومات عامة مش تشخيص. لو حاجة مقلقاكي، دكتور الأطفال هو اللي يقرر.
                    </p>
                  </section>
                )}
              </>
            )}

            {tab === 'lessons' && !currentLesson && (
              <section className="fw-panel">
                <h2 className="fw-label">الدروس</h2>
                {lessons.length === 0 ? (
                  <p className="fw-text">لم تُنشر دروس ثابتة لهذه الفئة بعد. يمكنك توليد مسودة للدرس التالي من سياق التخصص والعمر.</p>
                ) : (
                  <ul className="fw-lesson-list">
                    {lessons.map((lesson) => (
                      <li key={lesson.id}>
                        <button type="button" className="fw-lesson-row" onClick={() => setLessonId(lesson.id)}>
                          <span className="fw-lesson-icon" aria-hidden="true">{lesson.icon}</span>
                          <span className="fw-lesson-row-text">
                            <span className="fw-lesson-row-title">{lesson.title}</span>
                            <span className="fw-lesson-row-intro">{lesson.intro}</span>
                          </span>
                          {completed.includes(lesson.id) && <span className="fw-badge">تم</span>}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="fw-panel">
                  <h3 className="fw-label">تابعي المسار</h3>
                  <p className="fw-text">يُحفظ الدرس التالي على هذا الجهاز ضمن «{category}» وعمر {ageLabel}. الدروس المولدة آليًا مسودات تحتاج مراجعة قبل اعتمادها.</p>
                  <button type="button" className="fw-hero-btn" onClick={generateLesson} disabled={generatingLesson}>
                    {generatingLesson ? 'جاري إعداد الدرس…' : `ولّدي الدرس ${lessons.length + 1}`}
                  </button>
                  {lessonError && <p className="fw-hint fw-hint--error">{lessonError}</p>}
                </div>
              </section>
            )}

            {tab === 'lessons' && currentLesson && (
              <>
                <button type="button" className="fw-link fw-link--back" onClick={() => setLessonId(null)}>
                  كل الدروس
                </button>
                <LessonBody
                  lesson={currentLesson}
                  age={age}
                  done={completed.includes(currentLesson.id)}
                  onDone={() => setCompleted((old) => (old.includes(currentLesson.id) ? old : [...old, currentLesson.id]))}
                />
              </>
            )}

            {tab === 'scenarios' && (
              <section className="fw-panel">
                <div className="fw-progress-head">
                  <h2 className="fw-label">موقف تدريبي من محتوى المرحلة</h2>
                  {scenario && <span className="fw-progress-num">{scenario.title}</span>}
                </div>
                <p className="fw-text">تُنشأ المواقف عند الطلب من محتوى المرحلة والفئة المختارة. المواقف الثابتة لا تظهر إلا كبديل عند تعذر الاتصال.</p>
                <button
                  type="button"
                  className="fw-hero-btn"
                  onClick={() => {
                    if (scenarioFallback) setScenarioIndex((index) => index + 1)
                    generateScenario()
                  }}
                  disabled={generatingScenario}
                >
                  {generatingScenario ? 'جاري إعداد الموقف…' : scenario ? 'ولّدي موقفًا جديدًا' : 'ولّدي موقفًا تدريبيًا'}
                </button>
                {scenarioError && <p className="fw-hint fw-hint--error">{scenarioError}</p>}
                {scenarioNotice && <p className="fw-hint">{scenarioNotice}</p>}
                {scenario && <>
                  <p className="fw-text">{scenario.text}</p>
                  <ul className="fw-options">
                    {scenario.options.map((option, index) => {
                      const chosen = scenarioAnswer === index
                      const correct = scenario.correct === index
                      const revealed = scenarioAnswer !== null
                      const cls = revealed ? (correct ? ' is-correct' : chosen ? ' is-wrong' : '') : ''
                      return (
                        <li key={`${index}-${option}`}>
                          <button
                            type="button"
                            className={`fw-option${cls}`}
                            onClick={() => scenarioAnswer === null && setScenarioAnswer(index)}
                            disabled={revealed}
                          >
                            {option}
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </>}
                {scenarioAnswer !== null && (
                  <div className="fw-explain">
                    <p>{scenario.explain}</p>
                    <button
                      type="button"
                      className="fw-hero-btn"
                      onClick={() => {
                        if (scenarioFallback) setScenarioIndex((index) => index + 1)
                        generateScenario()
                      }}
                      disabled={generatingScenario}
                    >
                      موقف جديد
                    </button>
                  </div>
                )}
                {scenarioSources.length > 0 && <p className="fw-hint">مصادر المرحلة: {scenarioSources.map((source, index) => (
                  <span key={`${source.url}-${index}`}>{index ? ' · ' : ''}<a href={source.url} target="_blank" rel="noreferrer">{source.title || 'المصدر'}</a></span>
                ))}</p>}
              </section>
            )}

            {tab === 'tracker' && (category === 'الأكل والوزن' ? (
              <GrowthMeasurements
                entries={growth}
                onAdd={(entry) => setGrowth((old) => [...old, entry])}
                onDelete={(id) => setGrowth((old) => old.filter((entry) => entry.id !== id))}
              />
            ) : (
              <Tracker
                entries={log}
                onAdd={(entry) => setLog((old) => [...old, entry])}
                onDelete={(id) => setLog((old) => old.filter((entry) => entry.id !== id))}
              />
            ))}

            {tab === 'assistant' && (
              <>
                {assistantNeedsReview && (
                  <section className="fw-panel cp-doctor">
                    <h2 className="fw-label fw-label--warn">تنبيه: دليل التخصص قيد الإعداد أو المراجعة</h2>
                    <p className="fw-text">يمكنك السؤال؛ سيظهر للمساعد العمر والمرحلة وأي مصادر عامة مطابقة. لن تُعرض هذه المصادر على أنها مراجعة لهذا التخصص، وقد يوضح المساعد أن المعلومة المؤكدة غير متاحة.</p>
                  </section>
                )}
                <AssistantChat
                  stage={stageId}
                  category={category}
                  age={age}
                  ageLabel={ageLabel}
                  suggestions={data.suggestions}
                  data={data}
                  needsReview={assistantNeedsReview}
                />
              </>
            )}

            {Array.isArray(data.sources) && data.sources.length > 0 && (
              <section className="fw-panel cp-sources">
                <h2 className="fw-label">المصادر</h2>
                <ul className="cp-source-list">
                  {data.sources.map((source) => (
                    <li key={source.url}>
                      <a href={source.url} target="_blank" rel="noopener noreferrer">
                        {source.label}
                      </a>
                    </li>
                  ))}
                </ul>
                <p className="cp-source-note">
                  المحتوى مكتوب من معلومات المصادر دي، و«للمعلومات العامة وليس بديلاً عن الطبيب».
                </p>
              </section>
            )}
          </>
        )}
      </div>
    </main>
  )
}
