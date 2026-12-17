import { useEffect, useMemo, useRef, useState } from 'react'
import { CheckIcon, CrossIcon } from './Icons.jsx'
import TopBar from './TopBar.jsx'
import { askAssistant, buildCategoryContext, generateNextLesson, generateStageScenario, loadFoodWeight } from '../lib/assistant'
import './FoodWeight.css'

const STAGE = '0-2'
const CATEGORY = 'الأكل والوزن'
const KEY_COMPLETED = 'baraem-food-completed'
const KEY_GROWTH = 'baraem-food-growth'
const KEY_AGE = 'baraem-food-age'
const KEY_AI_LESSONS = 'baraem-food-ai-lessons'

const TABS = [
  ['home', 'الرئيسية'],
  ['lessons', 'الدروس'],
  ['scenarios', 'المحاكاة'],
  ['growth', 'النمو'],
  ['assistant', 'المساعد']
]

const SUGGESTIONS = [
  'طفلي بياكل كمية قليلة جدًا، أعمل إيه؟',
  'بيرفض الخضار في كل وجبة',
  'إزاي أنظم الحليب مع الوجبات؟',
  'إيه أفكار وجبات سهلة للعشاء؟'
]

// مصدر الرد زي ما التطبيق بيرجّعه: محلي (نموذج على الجهاز) / كلاود / محتوى / قاعدة.
const SOURCE_LABELS = {
  local: 'محلي',
  'workers-ai': 'كلاود',
  content: 'محتوى',
  rule: 'قاعدة'
}

function sourceLabel(source) {
  return SOURCE_LABELS[source] || ''
}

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

// الكتابة حرف حرف لرد المساعد: بتشتغل مرة واحدة لكل رد، وبتتقفل مع تقليل الحركة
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
  const band = lesson.content[age] || lesson.content[Object.keys(lesson.content)[0]]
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
        {band.actions.map((action) => (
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
        {band.avoid.map((item) => (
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

function AssistantChat({ age, ageLabel, data }) {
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
      const categoryContext = buildCategoryContext({ stage: STAGE, category: CATEGORY, age, data })
      const reply = await askAssistant({ stage: STAGE, category: CATEGORY, age, question: text, categoryContext })
      setMessages((old) => [
        ...old,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          kind: reply.kind,
          source: reply.source || 'workers-ai',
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

  function onSubmit(event) {
    event.preventDefault()
    send(input)
  }

  return (
    <section className="fw-panel fw-chat">
      <div className="fw-chat-head">
        <div>
          <h2 className="fw-lesson-title">اسألي المساعد</h2>
          <p className="fw-lesson-intro">
            بيرد من محتوى «الأكل والوزن» لمرحلة {ageLabel}. مش بديل عن دكتور الأطفال.
          </p>
        </div>
        <span className="fw-ai-badge">تجربة</span>
      </div>

      <div className="fw-chat-list" ref={listRef}>
        {messages.length === 0 && (
          <div className="fw-chat-empty">
            <p>اكتبي الموقف اللي بتمر بيه، وهنرجعلك بخطة عملية قصيرة.</p>
            <div className="fw-suggest">
              {SUGGESTIONS.map((s) => (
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
            className={`fw-bubble fw-bubble--${message.role}${message.kind === 'doctor' ? ' is-doctor' : ''}`}
          >
            {message.kind === 'doctor' && <span className="fw-bubble-tag">محتاج دكتور</span>}
            <p>
              <TypedText text={message.text} animate={Boolean(message.animate)} />
            </p>
            {message.role === 'assistant' && sourceLabel(message.source) && (
              <span className="fw-bubble-source">{sourceLabel(message.source)}</span>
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

      <form className="fw-chat-form" onSubmit={onSubmit}>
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

export default function FoodWeight({ stageId, stageTitle }) {
  const [status, setStatus] = useState('loading')
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [tab, setTab] = useState('home')
  const [age, setAge] = useState(() => readLocal(KEY_AGE, '12-18'))
  const [lessonId, setLessonId] = useState(null)
  const [completed, setCompleted] = useState(() => readLocal(KEY_COMPLETED, []))
  const [generatedByAge, setGeneratedByAge] = useState(() => readLocal(KEY_AI_LESSONS, {}))
  const [generatingLesson, setGeneratingLesson] = useState(false)
  const [lessonError, setLessonError] = useState('')
  const [growth, setGrowth] = useState(() => readLocal(KEY_GROWTH, []))
  const [scenarioIndex, setScenarioIndex] = useState(0)
  const [generatedScenario, setGeneratedScenario] = useState(null)
  const [scenarioFallback, setScenarioFallback] = useState(false)
  const [scenarioAnswer, setScenarioAnswer] = useState(null)
  const [scenarioSources, setScenarioSources] = useState([])
  const [scenarioNotice, setScenarioNotice] = useState('')
  const [scenarioError, setScenarioError] = useState('')
  const [generatingScenario, setGeneratingScenario] = useState(false)
  const [form, setForm] = useState({ date: new Date().toISOString().slice(0, 10), weight: '', height: '' })
  const [formNote, setFormNote] = useState(null)

  useEffect(() => {
    setGeneratedScenario(null)
    setScenarioFallback(false)
    setScenarioAnswer(null)
    setScenarioSources([])
    setScenarioNotice('')
    setScenarioError('')
    setScenarioIndex(0)
  }, [age])

  useEffect(() => {
    let alive = true
    loadFoodWeight(STAGE, CATEGORY)
      .then((content) => {
        if (!alive) return
        setData(content)
        setStatus('ready')
      })
      .catch((err) => {
        if (!alive) return
        setError(err.message || 'المحتوى ما وصلش')
        setStatus('error')
      })
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => writeLocal(KEY_AGE, age), [age])
  useEffect(() => writeLocal(KEY_COMPLETED, completed), [completed])
  useEffect(() => writeLocal(KEY_GROWTH, growth), [growth])
  useEffect(() => writeLocal(KEY_AI_LESSONS, generatedByAge), [generatedByAge])

  const ages = data?.ages || []
  const baseLessons = data?.lessons || []
  const generatedLessons = generatedByAge[age] || []
  const lessons = [...baseLessons, ...generatedLessons]
  const ageLabel = (ages.find((a) => a.id === age) || {}).label || ''
  const ageTitle = (ages.find((a) => a.id === age) || {}).title || ''
  const currentLesson = lessons.find((lesson) => lesson.id === lessonId) || null
  const progress = lessons.length ? Math.round((completed.length / lessons.length) * 100) : 0

  const sortedGrowth = useMemo(
    () => [...growth].sort((a, b) => String(a.date).localeCompare(String(b.date))),
    [growth]
  )

  const chart = useMemo(() => {
    if (sortedGrowth.length === 0) return null
    const weights = sortedGrowth.map((entry) => Number(entry.weight))
    const min = Math.min(...weights)
    const max = Math.max(...weights)
    const span = max - min || 1
    return sortedGrowth.map((entry) => ({
      id: entry.id,
      date: entry.date,
      weight: Number(entry.weight),
      height: Number(entry.height),
      heightPct: 28 + ((Number(entry.weight) - min) / span) * 72
    }))
  }, [sortedGrowth])

  function markComplete(id) {
    setCompleted((old) => (old.includes(id) ? old : [...old, id]))
  }

  function saveGrowth(event) {
    event.preventDefault()
    const weight = Number(form.weight)
    const height = Number(form.height)
    if (
      !form.date ||
      !Number.isFinite(weight) ||
      !Number.isFinite(height) ||
      weight <= 0 ||
      height <= 0 ||
      weight > 40 ||
      height > 130
    ) {
      setFormNote('راجعي التاريخ والوزن والطول قبل الحفظ.')
      return
    }
    setFormNote(null)
    setGrowth((old) => [...old, { id: Date.now(), date: form.date, weight, height }])
    setForm({ date: new Date().toISOString().slice(0, 10), weight: '', height: '' })
  }

  function deleteGrowth(id) {
    setGrowth((old) => old.filter((entry) => entry.id !== id))
  }

  const staticScenarios = data?.scenarios || []
  const scenario = generatedScenario || (scenarioFallback ? staticScenarios[scenarioIndex % (staticScenarios.length || 1)] : null)

  async function generateScenario() {
    if (generatingScenario) return
    setGeneratingScenario(true)
    setScenarioError('')
    setScenarioNotice('')
    setScenarioFallback(false)
    try {
      const result = await generateStageScenario({
        stage: STAGE,
        category: CATEGORY,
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
      const categoryContext = buildCategoryContext({ stage: STAGE, category: CATEGORY, age, data })
      const result = await generateNextLesson({ stage: STAGE, category: CATEGORY, age, categoryContext, lessonIndex: lessons.length + 1, previousLessons: lessons.map((lesson) => lesson.title) })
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
          <h1 className="fw-title">الأكل والوزن</h1>
          <p className="fw-sub">
            محتوى الفئة مع مساعد ذكي بيرد من نفس المحتوى. اختاري سن الطفل الأول.
          </p>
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
                <section className="fw-panel fw-hero">
                  <p className="fw-hero-kicker">{ageLabel}</p>
                  <h2 className="fw-hero-title">{ageTitle}</h2>
                  <p className="fw-hero-text">
                    اسألي المساعد عن أي موقف في الأكل والوزن، وهيرجعلك بخطة عملية من محتوى المرحلة دي.
                  </p>
                  <button type="button" className="fw-hero-btn" onClick={() => setTab('assistant')}>
                    اسألي المساعد
                  </button>
                </section>

                <section className="fw-panel">
                  <div className="fw-progress-head">
                    <h2 className="fw-label">تقدمك في الدروس</h2>
                    <span className="fw-progress-num">{completed.length} من {lessons.length}</span>
                  </div>
                  <div className="fw-progress">
                    <span style={{ width: `${progress}%` }} />
                  </div>
                  <button type="button" className="fw-link" onClick={() => setTab('lessons')}>
                    افتحي الدروس
                  </button>
                </section>

                <section className="fw-panel">
                  <h2 className="fw-label">أفكار وجبات</h2>
                  <ul className="fw-meals">
                    {(data.mealIdeas || []).map((meal) => (
                      <li key={meal.time} className="fw-meal">
                        <span className="fw-meal-time">{meal.time}</span>
                        <span className="fw-meal-ideas">{meal.ideas.join(' · ')}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              </>
            )}

            {tab === 'lessons' && !currentLesson && (
              <section className="fw-panel">
                <h2 className="fw-label">الدروس</h2>
                <ul className="fw-lesson-list">
                  {lessons.map((lesson) => (
                    <li key={lesson.id}>
                      <button
                        type="button"
                        className="fw-lesson-row"
                        onClick={() => setLessonId(lesson.id)}
                      >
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
                <div className="fw-panel">
                  <h3 className="fw-label">تابعي المسار</h3>
                  <p className="fw-text">يُحفظ الدرس التالي على هذا الجهاز ضمن «{CATEGORY}» وعمر {ageLabel}. الدروس المولدة آليًا مسودات تحتاج مراجعة قبل اعتمادها.</p>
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
                  onDone={() => markComplete(currentLesson.id)}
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
                <button type="button" className="fw-hero-btn" onClick={() => {
                  if (scenarioFallback) setScenarioIndex((index) => index + 1)
                  generateScenario()
                }} disabled={generatingScenario}>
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
                    <button type="button" className="fw-hero-btn" onClick={() => {
                      if (scenarioFallback) setScenarioIndex((index) => index + 1)
                      generateScenario()
                    }} disabled={generatingScenario}>
                      موقف جديد
                    </button>
                  </div>
                )}
                {scenarioSources.length > 0 && <p className="fw-hint">مصادر المرحلة: {scenarioSources.map((source, index) => (
                  <span key={`${source.url}-${index}`}>{index ? ' · ' : ''}<a href={source.url} target="_blank" rel="noreferrer">{source.title || 'المصدر'}</a></span>
                ))}</p>}
              </section>
            )}

            {tab === 'growth' && (
              <>
                <section className="fw-panel">
                  <h2 className="fw-label">سجلي قياس جديد</h2>
                  <form className="fw-form" onSubmit={saveGrowth}>
                    <label className="fw-field">
                      <span>التاريخ</span>
                      <input
                        type="date"
                        value={form.date}
                        onChange={(event) => setForm({ ...form, date: event.target.value })}
                      />
                    </label>
                    <label className="fw-field">
                      <span>الوزن (كجم)</span>
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.1"
                        min="0"
                        value={form.weight}
                        onChange={(event) => setForm({ ...form, weight: event.target.value })}
                      />
                    </label>
                    <label className="fw-field">
                      <span>الطول (سم)</span>
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.1"
                        min="0"
                        value={form.height}
                        onChange={(event) => setForm({ ...form, height: event.target.value })}
                      />
                    </label>
                    <button type="submit" className="fw-hero-btn">احفظي القياس</button>
                  </form>
                  {formNote && <p className="fw-hint fw-hint--error">{formNote}</p>}
                </section>

                {chart && (
                  <section className="fw-panel">
                    <h2 className="fw-label">مسار الوزن</h2>
                    <div className="fw-chart" role="img" aria-label="تغير الوزن مع القياسات">
                      {chart.map((point) => (
                        <span key={point.id} className="fw-bar" style={{ height: `${point.heightPct}%` }}>
                          <span className="fw-bar-value">{point.weight}</span>
                        </span>
                      ))}
                    </div>
                    <p className="fw-chart-note">
                      القياس الواحد مش تشخيص. المهم المسار مع الوقت، واعرضيه على دكتور الطفل.
                    </p>
                  </section>
                )}

                <section className="fw-panel">
                  <h2 className="fw-label">القياسات المحفوظة</h2>
                  {sortedGrowth.length === 0 ? (
                    <p className="fw-text">لسه مفيش قياسات. أول قياس هو بداية المتابعة.</p>
                  ) : (
                    <ul className="fw-growth-list">
                      {[...sortedGrowth].reverse().map((entry) => (
                        <li key={entry.id} className="fw-growth-row">
                          <span className="fw-growth-date">{entry.date}</span>
                          <span className="fw-growth-values">
                            {entry.weight} كجم · {entry.height} سم
                          </span>
                          <button
                            type="button"
                            className="fw-growth-del"
                            onClick={() => deleteGrowth(entry.id)}
                            aria-label="حذف القياس"
                          >
                            حذف
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </>
            )}

            {tab === 'assistant' && <AssistantChat age={age} ageLabel={ageLabel} data={data} />}
          </>
        )}
      </div>
    </main>
  )
}
