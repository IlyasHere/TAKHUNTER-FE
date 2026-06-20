import { GraduationCap, Heart, List, Star } from 'lucide-react'

function EventCard({ event, onClick, onToggleBookmark }) {
  return (
    <article
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(eventKey) => {
        if (eventKey.key === 'Enter' || eventKey.key === ' ') onClick?.()
      }}
      className="group cursor-pointer overflow-hidden rounded-[8px] bg-white shadow-[0_8px_22px_rgba(31,37,64,0.07)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_16px_32px_rgba(71,88,224,0.13)]"
    >
      <div className="relative h-[166px] rounded-t-[8px]">
        <div className="h-full overflow-hidden rounded-t-[8px]">
        <img
          src={event.image}
          alt={event.title}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        </div>
        <button
          className={`absolute right-4 top-4 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/35 text-white backdrop-blur-sm transition hover:bg-white/70 hover:text-[#5368EA] ${
            event.saved ? 'text-[#5368EA]' : 'text-white'
          }`}
          type="button"
          onClick={(clickEvent) => {
            clickEvent.stopPropagation()
            onToggleBookmark?.(event)
          }}
          aria-label={event.saved ? 'Hapus bookmark' : 'Simpan bookmark'}
        >
          <Heart className="h-5 w-5" fill={event.saved ? 'currentColor' : 'rgba(255,255,255,0.9)'} strokeWidth={2.2} />
        </button>
        <span className="absolute bottom-0 left-5 translate-y-1/2 rounded-[3px] bg-[#5368EA] px-5 py-2.5 text-[12px] font-semibold leading-none text-white shadow-[0_8px_18px_rgba(83,104,234,0.22)]">
          {event.category}
        </span>
      </div>

      <div className="px-5 pb-4 pt-8">
        <h3 className="line-clamp-2 min-h-[48px] text-[17px] font-semibold leading-[1.55] text-[#202433]">{event.title}</h3>

        <div className="mt-4 flex items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FFE8A8] text-[#202433]">
              <GraduationCap className="h-5 w-5" strokeWidth={2.1} />
            </span>
            <span className="truncate text-[14px] font-medium text-[#7A8191]">{event.organizer || 'TAK Hunter'}</span>
          </div>
          <span className="flex shrink-0 items-center gap-1.5 text-[14px] font-medium text-[#737B8F]">
            4.5
            <Star className="h-5 w-5 fill-[#F6BC22] text-[#F6BC22]" strokeWidth={2.1} />
          </span>
        </div>

        <div className="mt-4 border-t border-[#EEF0F7] pt-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3 text-[14px] font-medium text-[#7A8191]">
              <List className="h-5 w-5 shrink-0 text-[#7A8191]" strokeWidth={2.1} />
              <span className="truncate">{event.quota || 32} Peserta</span>
            </div>
            <p className="shrink-0 text-[16px] font-semibold leading-none text-[#5368EA]">{event.points} Poin</p>
          </div>
        </div>
      </div>
    </article>
  )
}

export default EventCard
