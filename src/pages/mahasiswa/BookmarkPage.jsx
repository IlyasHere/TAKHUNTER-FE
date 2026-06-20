import { Award, Bell, Check, MapPin, PlayCircle, RefreshCw, Search, Settings, Smartphone, UserRound, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import EventCard from '../../components/cards/EventCard'
import DashboardLayout from '../../components/layout/DashboardLayout'
import Modal from '../../components/ui/Modal'
import Toast from '../../components/ui/Toast'
import { API_BASE_URL } from '../../lib/api'
import { getBookmarkList, removeBookmark } from '../../services/bookmarkService'
import FormPendaftaran from './FormPendaftaran'

const BOOKMARK_PREVIEW_STORAGE_KEY = 'takHunterPreviewBookmarks'

const fallbackImage =
  'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=900&q=80'

const buildAssetUrl = (value) => {
  if (!value) return ''
  if (value.startsWith('http://') || value.startsWith('https://') || value.startsWith('data:')) return value

  const baseUrl = API_BASE_URL?.replace(/\/$/, '') || ''
  const path = value.startsWith('/') ? value : `/${value}`

  return `${baseUrl}${path}`
}

const formatDate = (value) => {
  if (!value) return '-'

  const date = new Date(`${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return value

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

const formatTime = (value) => {
  if (!value) return '-'
  return `${String(value).slice(0, 5).replace(':', '.')} WIB`
}

const normalizeCategory = (value) => {
  if (!value) return 'Lainnya'
  return String(value).charAt(0).toUpperCase() + String(value).slice(1).toLowerCase()
}

const normalizeValue = (value) => String(value || '').trim().toUpperCase()

const getLevelLabel = (value) => {
  const normalizedValue = normalizeValue(value)
  const labels = {
    UNIVERSITAS: 'Universitas',
    REGIONAL: 'Regional',
    NASIONAL: 'Nasional',
    INTERNASIONAL: 'Internasional',
  }

  return labels[normalizedValue] || '-'
}

const mapKegiatanToEvent = (item) => {
  const event = item.kegiatan || item.kegiatanDto || item.event || item
  const image = buildAssetUrl(event.bannerPath || event.bannerUrl || event.banner || event.gambarUrl || event.imageUrl)

  return {
    id: event.id,
    title: event.namaKegiatan || event.name || event.title || '-',
    category: normalizeCategory(event.kategori || event.category),
    levelLabel: getLevelLabel(event.tingkatKegiatan || event.tingkat || event.level),
    modeValue: normalizeValue(event.modeKegiatan || event.mode || event.eventMode) || 'OFFLINE',
    type: event.wajib || normalizeValue(event.statusKegiatan || event.statusWajib || event.jenisStatus) === 'WAJIB' ? 'WAJIB' : 'PILIHAN',
    date: formatDate(event.tanggalMulai || event.tanggal || event.date || event.startDate),
    time: formatTime(event.waktuMulai || event.waktu || event.time || event.startTime),
    location: event.lokasi || event.location || '-',
    organizer: event.eventOrganizerName || event.organizerName || event.penyelenggara || event.eoName || 'TAK Hunter',
    points: event.poinTak ?? event.pointTak ?? event.points ?? 0,
    quota: event.kuotaPeserta ?? event.quota ?? null,
    registrationEndDate: formatDate(event.pendaftaranSelesai || event.batasPendaftaran || event.registrationEndDate),
    description: event.deskripsi || event.description || 'Detail kegiatan belum tersedia.',
    image: image || fallbackImage,
    saved: true,
  }
}

const DESIGN_PREVIEW_EVENTS = [
  {
    id: 'preview-seminar-uiux',
    title: 'Seminar UI/UX Career Path 2026 Edition',
    category: 'Seminar',
    levelLabel: 'Universitas',
    modeValue: 'OFFLINE',
    type: 'WAJIB',
    date: '24 Jun 2026',
    time: '09.00 WIB',
    location: 'Auditorium Telkom University',
    organizer: 'HIMA Academy',
    points: 35,
    quota: 80,
    registrationEndDate: '22 Jun 2026',
    description: 'Preview desain kegiatan mahasiswa.',
    image: 'https://images.unsplash.com/photo-1517048676732-d65bc937f952?auto=format&fit=crop&w=900&q=80',
    saved: true,
  },
  {
    id: 'preview-bootcamp-web',
    title: 'The Complete Web Development Bootcamp',
    category: 'Bootcamp',
    levelLabel: 'Nasional',
    modeValue: 'ONLINE',
    type: 'PILIHAN',
    date: '28 Jun 2026',
    time: '13.00 WIB',
    location: 'Zoom Meeting',
    organizer: 'STK Academy',
    points: 49,
    quota: 120,
    registrationEndDate: '25 Jun 2026',
    description: 'Preview desain kegiatan mahasiswa.',
    image: 'https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=900&q=80',
    saved: true,
  },
  {
    id: 'preview-lomba-data',
    title: 'Data Analytics Competition 2026 Edition',
    category: 'Lomba',
    levelLabel: 'Regional',
    modeValue: 'OFFLINE',
    type: 'WAJIB',
    date: '02 Jul 2026',
    time: '10.00 WIB',
    location: 'Gedung Rektorat',
    organizer: 'LOA Academy',
    points: 55,
    quota: 60,
    registrationEndDate: '29 Jun 2026',
    description: 'Preview desain kegiatan mahasiswa.',
    image: 'https://images.unsplash.com/photo-1559136555-9303baea8ebd?auto=format&fit=crop&w=900&q=80',
    saved: true,
  },
  {
    id: 'preview-design-class',
    title: 'Creative Design Workshop for Students',
    category: 'Seminar',
    levelLabel: 'Universitas',
    modeValue: 'OFFLINE',
    type: 'PILIHAN',
    date: '05 Jul 2026',
    time: '08.30 WIB',
    location: 'Lab Multimedia',
    organizer: 'JDG Academy',
    points: 25,
    quota: 40,
    registrationEndDate: '01 Jul 2026',
    description: 'Preview desain kegiatan mahasiswa.',
    image: 'https://images.unsplash.com/photo-1542744173-8e7e53415bb0?auto=format&fit=crop&w=900&q=80',
    saved: true,
  },
  {
    id: 'preview-kepanitiaan-expo',
    title: 'Kepanitiaan Expo Kampus 2026 Edition',
    category: 'Kepanitiaan',
    levelLabel: 'Universitas',
    modeValue: 'OFFLINE',
    type: 'WAJIB',
    date: '08 Jul 2026',
    time: '15.00 WIB',
    location: 'Convention Hall',
    organizer: 'TAK Academy',
    points: 42,
    quota: 100,
    registrationEndDate: '05 Jul 2026',
    description: 'Preview desain kegiatan mahasiswa.',
    image: 'https://images.unsplash.com/photo-1523580846011-d3a5bc25702b?auto=format&fit=crop&w=900&q=80',
    saved: true,
  },
  {
    id: 'preview-public-speaking',
    title: 'Public Speaking Class for Future Leader',
    category: 'Bootcamp',
    levelLabel: 'Internasional',
    modeValue: 'ONLINE',
    type: 'PILIHAN',
    date: '12 Jul 2026',
    time: '19.00 WIB',
    location: 'Google Meet',
    organizer: 'JDG Academy',
    points: 39,
    quota: 90,
    registrationEndDate: '09 Jul 2026',
    description: 'Preview desain kegiatan mahasiswa.',
    image: 'https://images.unsplash.com/photo-1577896851231-70ef18881754?auto=format&fit=crop&w=900&q=80',
    saved: true,
  },
]

const getStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem('user')) || null
  } catch {
    return null
  }
}

const readPreviewBookmarkIds = () => {
  try {
    const value = JSON.parse(localStorage.getItem(BOOKMARK_PREVIEW_STORAGE_KEY) || '[]')
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}

const writePreviewBookmarkIds = (ids) => {
  localStorage.setItem(BOOKMARK_PREVIEW_STORAGE_KEY, JSON.stringify([...new Set(ids)]))
}

const isPreviewEvent = (id) => String(id).startsWith('preview-')

function BookmarkPage() {
  const navigate = useNavigate()
  const storedUser = getStoredUser()
  const username = storedUser?.name || 'Mahasiswa'
  const [bookmarks, setBookmarks] = useState([])
  const [selectedEvent, setSelectedEvent] = useState(null)
  const [modalType, setModalType] = useState(null)
  const [toastMessage, setToastMessage] = useState('')
  const [isNotificationOpen, setIsNotificationOpen] = useState(false)
  const [previewBookmarkIds, setPreviewBookmarkIds] = useState(() => readPreviewBookmarkIds())

  useEffect(() => {
    if (!localStorage.getItem('token')) {
      navigate('/login', { replace: true })
      return
    }

    getBookmarkList()
      .then((items) => setBookmarks(items.map(mapKegiatanToEvent)))
      .catch(() => setBookmarks([]))
  }, [navigate])

  const previewBookmarks = DESIGN_PREVIEW_EVENTS.filter((event) => previewBookmarkIds.includes(event.id))
  const bookmarkItems = [...bookmarks, ...previewBookmarks]
  const activeDetailEvent = selectedEvent || bookmarkItems[0]

  const handleToggleBookmark = async (event) => {
    if (isPreviewEvent(event.id)) {
      const nextIds = previewBookmarkIds.filter((id) => id !== event.id)
      setPreviewBookmarkIds(nextIds)
      writePreviewBookmarkIds(nextIds)
      if (String(selectedEvent?.id) === String(event.id)) setSelectedEvent(null)
      return
    }

    const previousBookmarks = bookmarks
    setBookmarks((currentBookmarks) => currentBookmarks.filter((bookmark) => String(bookmark.id) !== String(event.id)))
    if (String(selectedEvent?.id) === String(event.id)) setSelectedEvent(null)

    try {
      await removeBookmark(event.id)
    } catch (error) {
      setBookmarks(previousBookmarks)
      setToastMessage(error.message || 'Gagal menghapus bookmark.')
    }
  }

  return (
    <DashboardLayout hideTopbar mainClassName="h-screen overflow-hidden bg-[#F4F3FC] lg:p-0">
      <Toast message={toastMessage} onClose={() => setToastMessage('')} />
      <div className="grid h-screen overflow-hidden xl:grid-cols-[minmax(0,1fr)_338px]">
        <div className="min-w-0 overflow-y-auto px-5 py-6 lg:px-10 lg:py-9">
          <section className="mb-8 flex h-14 w-full max-w-[480px] items-center rounded-[12px] bg-white px-5 shadow-[0_12px_28px_rgba(41,49,91,0.06)]">
            <input
              type="text"
              placeholder="Cari bookmark..."
              className="h-full min-w-0 flex-1 bg-transparent text-sm font-medium text-[#202433] outline-none placeholder:text-[#B0B5C5]"
            />
            <Search className="h-6 w-6 text-[#5368EA]" strokeWidth={2.4} />
          </section>

          <section>
            <div className="mb-5">
              <h2 className="text-[22px] font-bold text-[#202433]">Bookmark</h2>
              <p className="mt-1 text-xs font-semibold text-[#A0A6B7]">{bookmarkItems.length} kegiatan tersimpan</p>
            </div>

            {bookmarkItems.length > 0 ? (
              <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                {bookmarkItems.map((event) => (
                  <EventCard
                    key={event.id}
                    event={{ ...event, saved: true }}
                    onClick={() => setSelectedEvent(event)}
                    onToggleBookmark={handleToggleBookmark}
                  />
                ))}
              </div>
            ) : (
              <p className="rounded-[12px] bg-white p-8 text-center text-sm font-semibold text-[#A0A6B7]">
                Belum ada bookmark.
              </p>
            )}
          </section>
        </div>

        <aside className="hidden h-screen overflow-y-auto bg-white xl:block">
          <div className="flex items-center justify-between gap-4 border-b border-[#EEF0F7] px-8 py-6">
            <div className="flex items-center gap-4">
              <button type="button" onClick={() => navigate('/profil')} className="flex h-10 w-10 items-center justify-center rounded-full text-[#5368EA] transition hover:bg-[#F2F4FF]" aria-label="Pengaturan">
                <Settings className="h-5 w-5" strokeWidth={2.4} />
              </button>
              <button type="button" onClick={() => setIsNotificationOpen((value) => !value)} className="relative flex h-10 w-10 items-center justify-center rounded-full text-[#5368EA] transition hover:bg-[#F2F4FF]" aria-label="Notifikasi">
                <Bell className="h-5 w-5" strokeWidth={2.4} />
              </button>
            </div>
            <button type="button" className="flex items-center gap-3 text-right" onClick={() => navigate('/profil')}>
              <span className="hidden sm:block">
                <span className="block max-w-[150px] truncate text-sm font-black text-[#202433]">{username}</span>
                <span className="block text-xs font-bold text-[#A0A6B7]">Lihat profil</span>
              </span>
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F2C14E] text-white shadow-[0_12px_26px_rgba(242,193,78,0.24)]">
                <UserRound className="h-6 w-6" strokeWidth={2.3} />
              </span>
            </button>
          </div>

          <SideDetailPanel event={activeDetailEvent} onRegister={() => {
            if (!activeDetailEvent) return
            setSelectedEvent(activeDetailEvent)
            setModalType('form')
          }} />
        </aside>
      </div>

      <Modal isOpen={Boolean(selectedEvent) && modalType === 'form'} onClose={() => setModalType(null)} maxWidth="max-w-3xl">
        {selectedEvent && modalType === 'form' ? (
          <FormPendaftaran event={selectedEvent} onClose={() => setModalType(null)} onSuccess={() => setModalType(null)} onBack={() => setModalType(null)} />
        ) : null}
      </Modal>

      <NotificationPanel isOpen={isNotificationOpen} onClose={() => setIsNotificationOpen(false)} />
    </DashboardLayout>
  )
}

function SideDetailPanel({ event, onRegister }) {
  if (!event) {
    return (
      <section className="p-8">
        <p className="text-sm font-semibold text-[#A0A6B7]">Pilih bookmark untuk melihat detail.</p>
      </section>
    )
  }

  const includedItems = [
    { icon: PlayCircle, text: `${event.date} • ${event.time}` },
    { icon: Smartphone, text: event.modeValue === 'ONLINE' ? 'Bisa diikuti secara online.' : 'Kegiatan dilaksanakan offline.' },
    { icon: MapPin, text: event.location || 'Lokasi akan diinformasikan.' },
    { icon: RefreshCw, text: `Batas pendaftaran: ${event.registrationEndDate || '-'}` },
    { icon: Award, text: `${event.points} poin TAK setelah kegiatan selesai.` },
  ]

  const learningItems = [
    `Mendapat pengalaman dari kategori ${event.category}.`,
    'Menambah portofolio kegiatan TAK mahasiswa.',
    'Memperluas relasi dengan peserta dan penyelenggara.',
  ]

  return (
    <section className="min-h-[calc(100vh-96px)] bg-white pb-8">
      <article className="overflow-hidden bg-white">
        <div className="relative -mt-px h-[430px] overflow-hidden">
          <img src={event.image} alt={event.title} className="h-full w-full object-cover object-[center_44%]" />
          <div className="absolute inset-0 bg-gradient-to-b from-white/5 via-white/15 to-white" />
          <div className="absolute inset-x-0 bottom-0 h-[260px] bg-gradient-to-t from-white via-white/90 via-55% to-transparent" />
          <span className="absolute left-6 top-6 rounded-[5px] bg-[#5368EA] px-4 py-2 text-xs font-bold text-white shadow-[0_10px_22px_rgba(83,104,234,0.24)]">
            {event.category}
          </span>
          <div className="absolute bottom-6 left-6 right-6">
            <h4 className="text-[20px] font-bold leading-snug text-[#202433]">{event.title}</h4>
            <p className="mt-2 line-clamp-2 text-sm font-medium leading-relaxed text-[#8E95A7]">{event.levelLabel || '-'}</p>
          </div>
        </div>

        <div className="px-6 pb-5 pt-5">
          <div className="mt-3 flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FFE8A8] text-[#202433]">
                <Award className="h-4 w-4" strokeWidth={2.2} />
              </span>
              <span className="truncate text-xs font-semibold text-[#7A8191]">{event.organizer || 'TAK Hunter'}</span>
            </div>
            <p className="shrink-0 text-[18px] font-bold text-[#5368EA]">{event.points} Poin</p>
          </div>

          <div className="mt-6">
            <h5 className="text-[15px] font-bold text-[#202433]">Deskripsi Kegiatan</h5>
            <p className="mt-3 text-sm font-medium leading-relaxed text-[#8E95A7]">{event.description}</p>
          </div>

          <div className="mt-6">
            <h5 className="text-[15px] font-bold text-[#202433]">Detail Kegiatan</h5>
            <div className="mt-4 space-y-4">
              {includedItems.map((item) => (
                <div key={item.text} className="flex items-start gap-3 text-sm font-medium leading-relaxed text-[#8E95A7]">
                  <item.icon className="mt-0.5 h-5 w-5 shrink-0 text-[#7A8191]" strokeWidth={2} />
                  <span>{item.text}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6">
            <h5 className="text-[15px] font-bold text-[#202433]">Yang kamu dapat</h5>
            <div className="mt-4 space-y-4">
              {learningItems.map((item) => (
                <div key={item} className="flex items-start gap-3 text-sm font-medium leading-relaxed text-[#8E95A7]">
                  <Check className="mt-0.5 h-5 w-5 shrink-0 text-[#9AD5B7]" strokeWidth={2.4} />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-8">
            <button
              type="button"
              onClick={onRegister}
              className="flex h-12 w-full items-center justify-center rounded-[10px] bg-[#5368EA] text-sm font-bold text-white transition hover:bg-[#0D329D]"
            >
              Daftar Sekarang
            </button>
          </div>
        </div>
      </article>
    </section>
  )
}

function NotificationPanel({ isOpen, onClose }) {
  return (
    <div className={`fixed bottom-6 right-6 z-50 w-[360px] max-w-[calc(100vw-32px)] transition-all duration-200 ${isOpen ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-6 opacity-0'}`}>
      <section className="overflow-hidden rounded-[14px] bg-white shadow-[0_24px_70px_rgba(31,37,64,0.22)] ring-1 ring-[#E8ECF7]">
        <div className="flex items-start justify-between gap-4 border-b border-[#EEF0F7] px-5 py-4">
          <div>
            <h3 className="text-[18px] font-bold text-[#202433]">Notifikasi</h3>
            <p className="mt-1 text-xs font-semibold text-[#A5ABBA]">Pembaruan terbaru dari kegiatanmu.</p>
          </div>
          <button type="button" onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#F4F3FC] text-[#596174]" aria-label="Tutup notifikasi">
            <X className="h-4 w-4" strokeWidth={2.5} />
          </button>
        </div>
        <div className="px-5 py-10 text-center">
          <Bell className="mx-auto h-6 w-6 text-[#5368EA]" strokeWidth={2.4} />
          <p className="mt-3 text-sm font-bold text-[#202433]">Belum ada notifikasi</p>
        </div>
      </section>
    </div>
  )
}

export default BookmarkPage
