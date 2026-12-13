import TopBar from './TopBar.jsx'
import { useSiteContent } from '../lib/siteContent'

// المفضلة — نفس شاشة التطبيق: الحفظ نفسه لسه مش مبني، بس الشكل والحالة الفاضية جاهزين.
export default function FavoritesPage() {
  const { content: pageContent } = useSiteContent('favorites', {})
  return (
    <main className="screen">
      <TopBar title={pageContent.title || 'المفضلة'} />
      <div className="wrap">
        <p className="page-sub">{pageContent.description || 'المواقف اللي حفظتها للرجوع السريع'}</p>

        <div className="empty-card">
          <div className="empty-card-icon empty-card-icon--heart">
            <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
              <path
                d="M12 20s-7.2-4.3-7.2-9.1A4.1 4.1 0 0 1 12 8.4a4.1 4.1 0 0 1 7.2 2.5C19.2 15.7 12 20 12 20z"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <p className="empty-card-title">{pageContent.emptyTitle || 'مفيش مواقف محفوظة لسه'}</p>
          <p className="empty-card-sub">{pageContent.emptyDescription || 'لما تحفظ موقف من جوه أي فئة هتلاقيه هنا على طول.'}</p>
        </div>
      </div>
    </main>
  )
}
