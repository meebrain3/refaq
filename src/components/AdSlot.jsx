// المكان الوحيد المخصص للإعلان. لما ييجي وقت AdSense، بيتحول لـ <ins class="adsbygoogle"> هنا.
export default function AdSlot() {
  return (
    <div className="ad-slot" data-ad-slot="card-bottom" aria-hidden="true">
      <span className="ad-slot-label">مكان إعلان</span>
      <span className="ad-slot-note">بيتحط هنا بعد ما التطبيق ينشر</span>
    </div>
  )
}
