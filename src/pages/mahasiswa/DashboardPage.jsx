import { Award, Bell, Check, ChevronLeft, ChevronRight, Code2, Filter, MapPin, PlayCircle, Presentation, RefreshCw, Search, Settings, Smartphone, Trophy, UserRound, UsersRound, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import EventCard from '../../components/cards/EventCard'
import DashboardLayout from '../../components/layout/DashboardLayout'
import Modal from '../../components/ui/Modal'
import Toast from '../../components/ui/Toast'
import { API_BASE_URL } from '../../lib/api'
import { addBookmark, getBookmarkIds, removeBookmark } from '../../services/bookmarkService'
import { getMahasiswaKegiatanList } from '../../services/kegiatanService'
import FormPendaftaran from './FormPendaftaran'
import heroIllustration from '../../../ICONEO.png'

const fallbackImage =
  'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=900&q=80'

const fallbackThumb =
  'https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=500&q=80'

const buildAssetUrl = (value) => {
  if (!value) return ''
  if (
    value.startsWith('http://') ||
    value.startsWith('https://') ||
    value.startsWith('data:')
  ) {
    return value
  }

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

const getDateValue = (value) => {
  if (!value) return null

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null

  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

const getDaysFromToday = (value) => {
  const today = getDateValue(new Date())
  const date = getDateValue(value)

  if (!today || !date) return null

  return Math.round((date - today) / 86400000)
}

const getSortTime = (value) => {
  if (!value) return 0

  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 0 : date.getTime()
}

const getRelativeDayLabel = (days) => {
  if (days === 0) return 'Hari ini'
  if (days === 1) return '1 hari lagi'
  return `${days} hari lagi`
}

const normalizeCategory = (value) => {
  if (!value) return 'Lainnya'

  return String(value).charAt(0).toUpperCase() + String(value).slice(1).toLowerCase()
}

const normalizeValue = (value) => String(value || '').trim().toUpperCase()

const getOptionValue = (value, options, fallback = '') => {
  const normalizedValue = normalizeValue(value)
  return options.find((option) => option.value === normalizedValue || normalizeValue(option.label) === normalizedValue)?.value || fallback
}

const getOptionLabel = (value, options, fallback = '-') => (
  options.find((option) => option.value === value)?.label || fallback
)

const CATEGORY_FILTERS = [
  { value: 'ALL', label: 'Semua Kategori' },
  { value: 'LOMBA', label: 'Lomba' },
  { value: 'SEMINAR', label: 'Seminar' },
  { value: 'BOOTCAMP', label: 'Bootcamp' },
  { value: 'KEPANITIAAN', label: 'Kepanitiaan' },
]

const LEVEL_FILTERS = [
  { value: 'ALL', label: 'Semua Tingkat' },
  { value: 'UNIVERSITAS', label: 'Universitas' },
  { value: 'REGIONAL', label: 'Regional' },
  { value: 'NASIONAL', label: 'Nasional' },
  { value: 'INTERNASIONAL', label: 'Internasional' },
]

const TAK_FILTERS = [
  { value: 'ALL', label: 'Semua TAK' },
  { value: 'WAJIB', label: 'TAK Wajib' },
  { value: 'PILIHAN', label: 'TAK Pilihan' },
]

const MODE_FILTERS = [
  { value: 'ALL', label: 'Semua Mode' },
  { value: 'OFFLINE', label: 'Offline' },
  { value: 'ONLINE', label: 'Online' },
]

const CATEGORY_CARDS = [
  { value: 'SEMINAR', label: 'Seminar', description: 'Talkshow, webinar, dan kelas singkat.', icon: Presentation },
  { value: 'BOOTCAMP', label: 'Bootcamp', description: 'Pelatihan intensif untuk skill baru.', icon: Code2 },
  { value: 'LOMBA', label: 'Lomba', description: 'Kompetisi kampus sampai internasional.', icon: Trophy },
  { value: 'KEPANITIAAN', label: 'Kepanitiaan', description: 'Pengalaman organisasi dan event.', icon: UsersRound },
]

const mapKegiatanToEvent = (event) => {
  const image = buildAssetUrl(
    event.bannerPath ||
      event.bannerUrl ||
      event.banner ||
      event.gambarUrl ||
      event.imageUrl
  )

  return {
    id: event.id,
    title: event.namaKegiatan || event.name || event.title || '-',
    category: normalizeCategory(event.kategori || event.category),
    categoryValue: getOptionValue(event.kategori || event.category, CATEGORY_FILTERS),
    levelValue: getOptionValue(event.tingkatKegiatan || event.tingkat || event.level, LEVEL_FILTERS),
    levelLabel: getOptionLabel(getOptionValue(event.tingkatKegiatan || event.tingkat || event.level, LEVEL_FILTERS), LEVEL_FILTERS),
    modeValue: getOptionValue(event.modeKegiatan || event.mode || event.eventMode, MODE_FILTERS),
    type: event.wajib || normalizeValue(event.statusKegiatan || event.statusWajib || event.jenisStatus) === 'WAJIB' ? 'WAJIB' : 'PILIHAN',
    date: formatDate(event.tanggalMulai || event.tanggal || event.date || event.startDate),
    time: formatTime(event.waktuMulai || event.waktu || event.time || event.startTime),
    location: event.lokasi || event.location || '-',
    organizer: event.eventOrganizerName || event.organizerName || event.penyelenggara || event.eoName || 'TAK Hunter',
    points: event.poinTak ?? event.pointTak ?? event.points ?? 0,
    quota: event.kuotaPeserta ?? event.quota ?? null,
    startDateValue: event.tanggalMulai || event.tanggal || event.date || event.startDate,
    registrationEndDateValue: event.pendaftaranSelesai || event.batasPendaftaran || event.registrationEndDate,
    registrationEndDate: formatDate(event.pendaftaranSelesai || event.batasPendaftaran || event.registrationEndDate),
    description: event.deskripsi || event.description || 'Detail kegiatan belum tersedia.',
    createdAt: event.createdAt || event.created_at || event.tanggalDibuat || event.updatedAt || event.tanggalMulai || event.tanggal,
    image: image || fallbackImage,
    thumb: image || fallbackThumb,
    saved: false,
    status: event.statusPublikasi || event.status,
  }
}

const DESIGN_PREVIEW_EVENTS = [
  {
    id: 'preview-seminar-uiux',
    title: 'Seminar UI/UX Career Path 2026 Edition',
    category: 'Seminar',
    categoryValue: 'SEMINAR',
    levelValue: 'UNIVERSITAS',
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
    thumb: 'https://images.unsplash.com/photo-1517048676732-d65bc937f952?auto=format&fit=crop&w=500&q=80',
    saved: true,
    status: 'AKTIF',
  },
  {
    id: 'preview-bootcamp-web',
    title: 'The Complete Web Development Bootcamp',
    category: 'Bootcamp',
    categoryValue: 'BOOTCAMP',
    levelValue: 'NASIONAL',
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
    thumb: 'https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=500&q=80',
    saved: false,
    status: 'AKTIF',
  },
  {
    id: 'preview-lomba-data',
    title: 'Data Analytics Competition 2026 Edition',
    category: 'Lomba',
    categoryValue: 'LOMBA',
    levelValue: 'REGIONAL',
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
    thumb: 'https://images.unsplash.com/photo-1559136555-9303baea8ebd?auto=format&fit=crop&w=500&q=80',
    saved: true,
    status: 'AKTIF',
  },
  {
    id: 'preview-design-class',
    title: 'Creative Design Workshop for Students',
    category: 'Seminar',
    categoryValue: 'SEMINAR',
    levelValue: 'UNIVERSITAS',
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
    thumb: 'https://images.unsplash.com/photo-1542744173-8e7e53415bb0?auto=format&fit=crop&w=500&q=80',
    saved: false,
    status: 'AKTIF',
  },
  {
    id: 'preview-kepanitiaan-expo',
    title: 'Kepanitiaan Expo Kampus 2026 Edition',
    category: 'Kepanitiaan',
    categoryValue: 'KEPANITIAAN',
    levelValue: 'UNIVERSITAS',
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
    thumb: 'https://images.unsplash.com/photo-1523580846011-d3a5bc25702b?auto=format&fit=crop&w=500&q=80',
    saved: true,
    status: 'AKTIF',
  },
  {
    id: 'preview-public-speaking',
    title: 'Public Speaking Class for Future Leader',
    category: 'Bootcamp',
    categoryValue: 'BOOTCAMP',
    levelValue: 'INTERNASIONAL',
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
    thumb: 'https://images.unsplash.com/photo-1577896851231-70ef18881754?auto=format&fit=crop&w=500&q=80',
    saved: false,
    status: 'AKTIF',
  },
]

const BOOKMARK_PREVIEW_STORAGE_KEY = 'takHunterPreviewBookmarks'
const LAST_SELECTED_EVENT_STORAGE_KEY = 'takHunterLastSelectedEventId'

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

const readLastSelectedEventId = () => localStorage.getItem(LAST_SELECTED_EVENT_STORAGE_KEY) || ''

const writeLastSelectedEventId = (id) => {
  if (!id) return
  localStorage.setItem(LAST_SELECTED_EVENT_STORAGE_KEY, String(id))
}

const isPreviewEvent = (id) => String(id).startsWith('preview-')

const getStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem('user')) || null
  } catch {
    return null
  }
}

const buildMahasiswaNotifications = (events) => {
  const notifications = []

  events.forEach((event) => {
    const registrationDaysLeft = getDaysFromToday(event.registrationEndDateValue)
    const eventDaysLeft = getDaysFromToday(event.startDateValue)

    if ([3, 1].includes(registrationDaysLeft)) {
      notifications.push({
        id: `registration-close-${event.id}-${registrationDaysLeft}`,
        title: registrationDaysLeft === 3 ? 'Pendaftaran hampir ditutup' : 'Pendaftaran ditutup besok',
        message: `Pendaftaran ${event.title} akan ditutup dalam ${getRelativeDayLabel(registrationDaysLeft).toLowerCase()}.`,
        time: getRelativeDayLabel(registrationDaysLeft),
        tone: registrationDaysLeft === 3 ? 'amber' : 'red',
      })
    }

    if ([3, 2, 1].includes(eventDaysLeft)) {
      notifications.push({
        id: `event-start-${event.id}-${eventDaysLeft}`,
        title: 'Kegiatan segera dimulai',
        message: `${event.title} akan mulai dalam ${getRelativeDayLabel(eventDaysLeft).toLowerCase()}.`,
        time: getRelativeDayLabel(eventDaysLeft),
        tone: eventDaysLeft === 1 ? 'purple' : 'blue',
      })
    }
  })

  return notifications.slice(0, 12)
}

function FilterSelect({ label, name, value, options, onChange }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-wide text-[#8A93A8]">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(name, event.target.value)}
        className="h-9 w-full rounded-lg border border-[#DDE3F0] bg-[#F8FAFF] px-3 text-xs font-semibold text-[#202433] outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    </label>
  )
}

function DashboardPage() {
  const navigate = useNavigate()
  const storedUser = getStoredUser()
  const username = storedUser?.name || 'Mahasiswa'
  const [events, setEvents] = useState([])
  const [selectedEvent, setSelectedEvent] = useState(null)
  const [modalType, setModalType] = useState(null)
  const [filters, setFilters] = useState({
    category: 'ALL',
    level: 'ALL',
    tak: 'ALL',
    mode: 'ALL',
  })
  const [isLoadingEvents, setIsLoadingEvents] = useState(true)
  const [eventsError, setEventsError] = useState('')
  const [toastMessage, setToastMessage] = useState('')
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const [isNotificationOpen, setIsNotificationOpen] = useState(false)
  const [localNotifications, setLocalNotifications] = useState([])
  const [previewBookmarkIds, setPreviewBookmarkIds] = useState(() => readPreviewBookmarkIds())
  const [isLatestHeroOpen, setIsLatestHeroOpen] = useState(false)
  const [latestHeroIndex, setLatestHeroIndex] = useState(0)

  useEffect(() => {
    Promise.all([
      getMahasiswaKegiatanList(),
      getBookmarkIds().catch(() => []),
    ])
      .then(([kegiatan, bookmarkIds]) => {
        const bookmarkIdSet = new Set(bookmarkIds.map((id) => Number(id)))
        const mappedEvents = kegiatan
          .filter(
            (event) =>
              !event.statusPublikasi ||
              event.statusPublikasi === 'AKTIF' ||
              event.status === 'AKTIF'
          )
          .map(mapKegiatanToEvent)
          .map((event) => ({ ...event, saved: bookmarkIdSet.has(Number(event.id)) }))

        setEvents(mappedEvents)
      })
      .catch((error) => {
        setEventsError(error.message || 'Gagal memuat data kegiatan.')
      })
      .finally(() => {
        setIsLoadingEvents(false)
      })
  }, [navigate])

  const dashboardEvents = events.length >= 6
    ? events
    : [
        ...events,
        ...DESIGN_PREVIEW_EVENTS.map((event) => ({
          ...event,
          saved: previewBookmarkIds.includes(event.id),
        })),
      ].slice(0, 6)

  const filteredEvents = dashboardEvents.filter((event) => {
    const matchesCategory = filters.category === 'ALL' || event.categoryValue === filters.category
    const matchesLevel = filters.level === 'ALL' || event.levelValue === filters.level
    const matchesTak = filters.tak === 'ALL' || event.type === filters.tak
    const matchesMode = filters.mode === 'ALL' || event.modeValue === filters.mode

    return matchesCategory && matchesLevel && matchesTak && matchesMode
  })
  const activeDetailEvent = selectedEvent || filteredEvents[0] || dashboardEvents[0]
  const notificationItems = [...localNotifications, ...buildMahasiswaNotifications(events)].slice(0, 20)
  const latestHeroEvents = [...dashboardEvents]
    .sort((firstEvent, secondEvent) => {
      const timeDiff = getSortTime(secondEvent.createdAt) - getSortTime(firstEvent.createdAt)
      if (timeDiff !== 0) return timeDiff

      return Number(secondEvent.id) - Number(firstEvent.id)
    })
    .slice(0, 4)
  const activeLatestEvent = latestHeroEvents[latestHeroIndex] || latestHeroEvents[0]

  useEffect(() => {
    setLatestHeroIndex(0)
  }, [latestHeroEvents.length])

  useEffect(() => {
    if (selectedEvent || dashboardEvents.length === 0) return

    const lastSelectedEventId = readLastSelectedEventId()
    if (!lastSelectedEventId) return

    const restoredEvent = dashboardEvents.find((event) => String(event.id) === String(lastSelectedEventId))
    if (restoredEvent) {
      setSelectedEvent(restoredEvent)
    }
  }, [dashboardEvents, selectedEvent])

  const handleFilterChange = (name, value) => {
    setFilters((currentFilters) => ({ ...currentFilters, [name]: value }))
  }

  const resetFilters = () => {
    setFilters({
      category: 'ALL',
      level: 'ALL',
      tak: 'ALL',
      mode: 'ALL',
    })
  }

  const showPreviousLatestEvent = (event) => {
    event.stopPropagation()
    if (latestHeroEvents.length <= 1) return

    setLatestHeroIndex((currentIndex) => (
      currentIndex === 0 ? latestHeroEvents.length - 1 : currentIndex - 1
    ))
  }

  const showNextLatestEvent = (event) => {
    event.stopPropagation()
    if (latestHeroEvents.length <= 1) return

    setLatestHeroIndex((currentIndex) => (
      currentIndex === latestHeroEvents.length - 1 ? 0 : currentIndex + 1
    ))
  }

  const openDetailModal = (event) => {
    setSelectedEvent(event)
    writeLastSelectedEventId(event?.id)
    setModalType(null)
  }

  const updateEventSavedState = (eventId, saved) => {
    setEvents((currentEvents) => currentEvents.map((event) => (
      String(event.id) === String(eventId) ? { ...event, saved } : event
    )))
    setSelectedEvent((currentEvent) => (
      currentEvent && String(currentEvent.id) === String(eventId) ? { ...currentEvent, saved } : currentEvent
    ))
  }

  const handleToggleBookmark = async (event) => {
    const nextSaved = !event.saved

    if (isPreviewEvent(event.id)) {
      const ids = readPreviewBookmarkIds()
      const nextIds = nextSaved ? [...ids, event.id] : ids.filter((id) => id !== event.id)
      writePreviewBookmarkIds(nextIds)
      setPreviewBookmarkIds([...new Set(nextIds)])
      setSelectedEvent((currentEvent) => (
        currentEvent && String(currentEvent.id) === String(event.id) ? { ...currentEvent, saved: nextSaved } : currentEvent
      ))
      return
    }

    updateEventSavedState(event.id, nextSaved)

    try {
      if (nextSaved) {
        await addBookmark(event.id)
      } else {
        await removeBookmark(event.id)
      }
    } catch (error) {
      updateEventSavedState(event.id, event.saved)
      setToastMessage(error.message || 'Gagal memperbarui bookmark.')
    }
  }

  const closeModal = () => {
    setModalType(null)
  }

  const handleRegistrationSuccess = () => {
    const registeredEvent = selectedEvent
    closeModal()
    setToastMessage('Pendaftaran kegiatan berhasil disimpan.')
    if (registeredEvent) {
      setLocalNotifications((currentNotifications) => [
        {
          id: `registration-success-${registeredEvent.id}-${Date.now()}`,
          title: 'Pendaftaran berhasil',
          message: `Kamu berhasil mendaftar ke ${registeredEvent.title}.`,
          time: 'Baru saja',
          tone: 'green',
        },
        ...currentNotifications,
      ].slice(0, 10))
    }
  }

  useEffect(() => {
    if (!toastMessage) return undefined

    const timeoutId = window.setTimeout(() => setToastMessage(''), 3500)
    return () => window.clearTimeout(timeoutId)
  }, [toastMessage])

  return (
    <DashboardLayout title="Dashboard Mahasiswa" hideTopbar mainClassName="h-screen overflow-hidden bg-[#F4F3FC] lg:p-0">
      <Toast message={toastMessage} onClose={() => setToastMessage('')} />
      <div className="grid h-screen overflow-hidden xl:grid-cols-[minmax(0,1fr)_338px]">
      <div className="min-w-0 overflow-y-auto px-5 py-6 lg:px-10 lg:py-9">
        <section className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex h-14 w-full max-w-[480px] items-center rounded-[12px] bg-white px-5 shadow-[0_12px_28px_rgba(41,49,91,0.06)]">
            <input
              type="text"
              placeholder="Cari kegiatan..."
              className="h-full min-w-0 flex-1 bg-transparent text-sm font-medium text-[#202433] outline-none placeholder:text-[#B0B5C5]"
            />
            <Search className="h-6 w-6 text-[#5368EA]" strokeWidth={2.4} />
          </div>
        </section>

        <section
          className={`relative min-h-[224px] overflow-hidden rounded-[12px] text-left text-white shadow-[0_18px_38px_rgba(83,104,234,0.22)] transition-colors duration-300 ${
            isLatestHeroOpen ? 'bg-[#202433]' : 'bg-[#5368EA] px-8 py-8'
          }`}
          onClick={() => {
            if (isLatestHeroOpen && activeLatestEvent) openDetailModal(activeLatestEvent)
          }}
        >
          {isLatestHeroOpen && activeLatestEvent ? (
            <>
              <img
                key={activeLatestEvent.id}
                src={activeLatestEvent.image}
                alt={activeLatestEvent.title}
                className="absolute inset-0 h-full w-full object-cover object-center transition duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#141827]/90 via-[#141827]/62 to-[#141827]/18" />
              <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#141827]/72 to-transparent" />

              <div className="absolute right-4 top-1/2 z-20 flex -translate-y-1/2 items-center gap-2">
                <button
                  type="button"
                  onClick={showPreviousLatestEvent}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/18 text-white backdrop-blur transition hover:bg-white hover:text-[#202433]"
                  aria-label="Kegiatan terbaru sebelumnya"
                >
                  <ChevronLeft className="h-5 w-5" strokeWidth={2.6} />
                </button>

                <button
                  type="button"
                  onClick={showNextLatestEvent}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/18 text-white backdrop-blur transition hover:bg-white hover:text-[#202433]"
                  aria-label="Kegiatan terbaru berikutnya"
                >
                  <ChevronRight className="h-5 w-5" strokeWidth={2.6} />
                </button>
              </div>

              <div className="relative z-10 flex min-h-[224px] max-w-[720px] flex-col justify-center px-8 pb-8 pt-6 sm:px-14 lg:px-16">
                <h1 className="max-w-[620px] text-[22px] font-bold leading-tight text-white sm:text-[28px]">
                  {activeLatestEvent.title}
                </h1>
                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold text-white/88">
                  <span>{activeLatestEvent.date} • {activeLatestEvent.time}</span>
                  <span>{activeLatestEvent.location}</span>
                  <span>{activeLatestEvent.organizer}</span>
                </div>

                <div className="mt-5 flex items-center gap-2">
                  {latestHeroEvents.map((event, index) => (
                    <button
                      key={event.id}
                      type="button"
                      onClick={(clickEvent) => {
                        clickEvent.stopPropagation()
                        setLatestHeroIndex(index)
                      }}
                      className={`h-2 rounded-full transition-all ${
                        index === latestHeroIndex ? 'w-8 bg-white' : 'w-2 bg-white/45 hover:bg-white/75'
                      }`}
                      aria-label={`Lihat kegiatan terbaru ${index + 1}`}
                    />
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              <span className="absolute right-24 top-[-70px] h-52 w-52 rounded-full bg-white/10" />
              <span className="absolute bottom-[-90px] right-4 h-64 w-64 rounded-full border border-white/15" />
              <span className="absolute bottom-0 right-12 hidden h-[150px] w-[112px] rounded-t-[60px] bg-white/20 lg:block" />
              <img
                src={heroIllustration}
                alt=""
                className="pointer-events-none absolute bottom-[-70px] right-20 hidden h-[400px] w-auto select-none object-contain lg:block xl:right-28"
                aria-hidden="true"
              />
              <div className="relative z-10 max-w-[640px] pl-5 pt-3">
                <p className="font-['Poppins',sans-serif] text-[15px] font-semibold leading-tight text-white">
                  Hai, {username}
                </p>
                <h1 className="mt-2 max-w-[600px] font-['Poppins',sans-serif] text-[16px] font-semibold leading-snug text-white">
                  Temukan kegiatan sesuai kebutuhan TAK kamu
                </h1>
                <p className="mt-3 max-w-[520px] font-['Poppins',sans-serif] text-[15px] font-medium leading-relaxed text-white/90">
                  Daftar, simpan, dan pantau aktivitasmu
                </p>
                <button
                  type="button"
                  onClick={() => setIsLatestHeroOpen(true)}
                  className="mt-6 inline-flex h-9 min-w-[160px] items-center justify-center rounded-[7px] border-2 border-white/55 px-6 font-['Poppins',sans-serif] text-[12px] font-semibold text-white transition hover:bg-white hover:text-[#5368EA]"
                >
                  Kegiatan Terbaru
                </button>
              </div>
            </>
          )}
        </section>

        <section id="kegiatan-tersedia" className="mt-8 scroll-mt-6">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-[22px] font-bold text-[#202433]">Kategori</h2>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {CATEGORY_CARDS.map((category) => {
              const Icon = category.icon
              const isActive = filters.category === category.value

              return (
                <button
                  key={category.value}
                  type="button"
                  onClick={() => handleFilterChange('category', isActive ? 'ALL' : category.value)}
                  className={`min-h-[164px] rounded-[12px] bg-white px-5 py-6 text-center shadow-[0_14px_28px_rgba(41,49,91,0.08)] transition hover:-translate-y-1 hover:shadow-[0_18px_34px_rgba(41,49,91,0.12)] ${
                    isActive ? 'ring-2 ring-[#5368EA]' : ''
                  }`}
                >
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[14px] bg-[#F0F2FF] text-[#5368EA]">
                    <Icon className="h-8 w-8" strokeWidth={2.2} />
                  </div>
                  <h3 className="mt-4 text-[15px] font-bold leading-tight text-[#202433]">{category.label}</h3>
                  <p className="mx-auto mt-2 max-w-[180px] text-xs font-medium leading-relaxed text-[#A0A6B7]">{category.description}</p>
                </button>
              )
            })}
          </div>
        </section>

        <section className="mt-8">
          <div className="relative mb-5">
            <div className="flex flex-col gap-5">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <h2 className="text-[18px] font-bold text-[#202433]">Kegiatan Tersedia</h2>
                  <p className="mt-1 text-xs font-semibold text-[#A0A6B7]">
                    {isLoadingEvents
                      ? 'Memuat daftar kegiatan...'
                      : `${filteredEvents.length} dari ${dashboardEvents.length} kegiatan ditampilkan`}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setIsFilterOpen((value) => !value)}
                  className="flex w-fit items-center gap-2 rounded-lg bg-[#F0F2FF] px-4 py-3 text-xs font-bold text-[#5368EA] transition hover:bg-[#5368EA] hover:text-white"
                >
                  <Filter className="h-4 w-4" strokeWidth={2.4} />
                  Filter
                </button>
              </div>

              {isFilterOpen ? (
                <div className="absolute right-0 top-[58px] z-20 w-[272px] max-w-[calc(100vw-48px)] rounded-[10px] border border-[#E1E6F2] bg-white p-3.5 shadow-[0_18px_42px_rgba(41,49,91,0.16)]">
                  <div className="mb-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() => setIsFilterOpen(false)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[#596174] transition hover:bg-[#F0F2FF] hover:text-[#5368EA]"
                      aria-label="Tutup filter"
                    >
                      <X className="h-4 w-4" strokeWidth={2.25} />
                    </button>
                  </div>

                  <div className="grid gap-2.5">
                    <FilterSelect label="Kategori" name="category" value={filters.category} options={CATEGORY_FILTERS} onChange={handleFilterChange} />
                    <FilterSelect label="Tingkat" name="level" value={filters.level} options={LEVEL_FILTERS} onChange={handleFilterChange} />
                    <FilterSelect label="TAK" name="tak" value={filters.tak} options={TAK_FILTERS} onChange={handleFilterChange} />
                    <FilterSelect label="Mode" name="mode" value={filters.mode} options={MODE_FILTERS} onChange={handleFilterChange} />
                  </div>

                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="h-9 flex-1 rounded-lg bg-[#F0F2FF] px-3 text-xs font-bold text-[#5368EA] transition hover:bg-[#E7EAFF]"
                    >
                      Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsFilterOpen(false)}
                      className="h-9 flex-1 rounded-lg bg-[#5368EA] px-3 text-xs font-bold text-white transition hover:bg-[#0D329D]"
                    >
                      Terapkan
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
          <div>
        {eventsError ? (
          <p className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">
            {eventsError}
          </p>
        ) : null}

        {isLoadingEvents ? (
          <p className="rounded-2xl bg-white p-8 text-center text-sm font-semibold text-[#747B8E]">
            Memuat data kegiatan...
          </p>
        ) : null}

        {!isLoadingEvents && filteredEvents.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {filteredEvents.map((event) => (
              <EventCard key={event.id} event={event} onClick={() => openDetailModal(event)} onToggleBookmark={handleToggleBookmark} />
            ))}
          </div>
        ) : null}

        {!isLoadingEvents && filteredEvents.length === 0 ? (
          <p className="rounded-2xl bg-white p-8 text-center text-sm font-semibold text-[#747B8E]">
            Belum ada kegiatan tersedia.
          </p>
        ) : null}
        </div>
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
              {notificationItems.length > 0 ? <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#FF7048]" /> : null}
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

      <Modal isOpen={Boolean(selectedEvent) && modalType === 'form'} onClose={closeModal} maxWidth="max-w-3xl">
        {selectedEvent && modalType === 'form' ? (
          <FormPendaftaran event={selectedEvent} onClose={closeModal} onSuccess={handleRegistrationSuccess} onBack={closeModal} />
        ) : null}
      </Modal>
      <NotificationPanel isOpen={isNotificationOpen} onClose={() => setIsNotificationOpen(false)} items={notificationItems} />
    </DashboardLayout>
  )
}

function SideDetailPanel({ event, onRegister }) {
  if (!event) {
    return (
      <section className="rounded-[14px] bg-[#F7F8FF] p-5 text-center">
        <p className="text-sm font-semibold text-[#A0A6B7]">Pilih kegiatan untuk melihat detail.</p>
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
            <p className="mt-2 line-clamp-2 text-sm font-medium leading-relaxed text-[#8E95A7]">{event.levelLabel || event.levelValue || '-'}</p>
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

function NotificationPanel({ isOpen, onClose, items }) {
  const toneClass = {
    blue: 'bg-[#F0F3FF] text-[#5368EA]',
    green: 'bg-[#E9F9EF] text-[#16A34A]',
    amber: 'bg-[#FFF4D6] text-[#D19000]',
    red: 'bg-[#FFE5E5] text-[#C91616]',
    purple: 'bg-[#F2EAFE] text-[#8A4FEA]',
  }

  return (
    <div
      className={`fixed bottom-6 right-6 z-50 w-[360px] max-w-[calc(100vw-32px)] transition-all duration-200 ${
        isOpen ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-6 opacity-0'
      }`}
    >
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

        <div className="max-h-[430px] overflow-y-auto px-3 py-3">
          {items.length === 0 ? (
            <div className="rounded-[10px] px-3 py-10 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#F0F3FF] text-[#5368EA]">
                <Bell className="h-5 w-5" strokeWidth={2.4} />
              </div>
              <p className="mt-3 text-sm font-bold text-[#202433]">Belum ada notifikasi</p>
              <p className="mt-1 text-xs font-semibold leading-relaxed text-[#8B93A6]">
                Pembaruan kegiatan akan muncul di sini.
              </p>
            </div>
          ) : null}

          {items.map((item) => (
            <article key={item.id} className="flex gap-3 rounded-[10px] px-3 py-3 transition hover:bg-[#F7F8FE]">
              <div className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${toneClass[item.tone] || toneClass.blue}`}>
                <Bell className="h-4 w-4" strokeWidth={2.4} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <h4 className="text-sm font-extrabold leading-snug text-[#202433]">{item.title}</h4>
                  <span className="shrink-0 text-[10px] font-bold text-[#A5ABBA]">{item.time}</span>
                </div>
                <p className="mt-1 text-xs font-semibold leading-relaxed text-[#6D7486]">{item.message}</p>
              </div>
            </article>
          ))}
        </div>

        <div className="border-t border-[#EEF0F7] bg-[#FAFBFF] px-5 py-3">
          <p className="text-center text-xs font-extrabold text-[#5368EA]">
            {items.length > 0 ? `${items.length} notifikasi terbaru` : 'Belum ada notifikasi'}
          </p>
        </div>
      </section>
    </div>
  )
}

export default DashboardPage
