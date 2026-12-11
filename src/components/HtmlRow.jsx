import { NextIcon } from './Icons.jsx'

// ارتفاع كارت المرحلة = عرضه × نسبة بانر المرحلة، فالصف بياخد نفس الارتفاع بالظبط
// عن طريق aspect-ratio (مش رقم ثابت) عشان يفضل مطابق على أي عرض شاشة.
export const STAGE_CARD_RATIO = {
  '0-2': '800 / 228',
  '3-5': '800 / 214',
  '6-8': '800 / 198',
  '9-11': '800 / 195',
  '12-14': '800 / 189',
  '15-18': '800 / 180',
}

// صف مبني بـHTML: خلفية بلون الصف من الشيت، أيقونة وصورة مقصوصين منه، والاسم نص.
export default function HtmlRow({ row, base }) {
  return (
    <>
      {row.avatar ? (
        <span className="avatar-live hrow-avatar-live">
          <img
            className="hrow-avatar"
            src={`${base}${row.motion || row.avatar}`}
            alt=""
            loading="lazy"
            decoding="async"
            // لو الـ WebP المتحرك لسه ما اترفعش أو النت واقف، نرجع للـ PNG الثابت مرة واحدة
            onError={(e) => {
              const img = e.currentTarget
              if (row.motion && !img.dataset.fallback) {
                img.dataset.fallback = '1'
                img.src = `${base}${row.avatar}`
              }
            }}
          />
        </span>
      ) : (
        <img className="hrow-photo" src={`${base}${row.photo}`} alt="" loading="lazy" decoding="async" />
      )}
      <span className={row.name.length > 20 ? 'hrow-name hrow-name--long' : 'hrow-name'}>{row.name}</span>
      <img className="hrow-icon" src={`${base}${row.icon}`} alt="" loading="lazy" decoding="async" />
      <span className="hrow-chev">
        <NextIcon />
      </span>
    </>
  )
}

export function rowStyle(row, stageId) {
  return {
    aspectRatio: STAGE_CARD_RATIO[stageId],
    background: `linear-gradient(90deg, ${row.bg[0]}, ${row.bg[1]})`,
  }
}
