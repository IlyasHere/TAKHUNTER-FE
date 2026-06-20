import {
  AlertTriangle,
  Bell,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Code2,
  Search,
  Settings,
  Sparkles,
  Trash2,
  Trophy,
  UserRound,
  UsersRound,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Toast from '../../components/ui/Toast'
import { checkAuth } from '../../services/authService'
import { deleteKegiatan, getKegiatanList, getKegiatanPendaftaranList } from '../../services/kegiatanService'
import { addStoredNotification, clearStoredNotifications, getStoredNotifications } from '../../utils/notificationStore'
import iconEO from '../../../ICONEO.png'
import EOEventsTable from './components/EOEventsTable'
import EOLayout from './components/EOLayout'

const EO_TOAST_STORAGE_KEY = 'eoToastMessage'

const getStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem('user')) || null
  } catch {
    return null
  }
}

function DeleteConfirmationModal({ event, isDeleting, onCancel, onConfirm }) {
  if (!event) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/45 px-4 py-6 backdrop-blur-sm">
      <div className="w-full max-w-sm overflow-hidden rounded-2xl border border-[#F4C7C7] bg-white shadow-[0_24px_64px_rgba(17,24,39,0.24)]">
        <div className="relative border-b border-[#F2E1E1] bg-[#FFF7F7] px-5 pb-5 pt-6 text-center">
          <button type="button" className="absolute right-3 top-3 rounded-lg p-2 text-[#6B7280] transition hover:bg-white hover:text-[#171B29]" onClick={onCancel} aria-label="Tutup modal">
            <X className="h-5 w-5" strokeWidth={2.5} />
          </button>
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-[#FFE5E5] text-[#DC1717]">
            <AlertTriangle className="h-7 w-7" strokeWidth={2.5} />
          </div>
          <div>
            <h3 className="text-lg font-bold text-[#171B29]">Hapus kegiatan?</h3>
            <p className="mx-auto mt-1 max-w-[300px] text-sm font-medium leading-relaxed text-[#5B6170]">
              Apakah yakin ingin menghapus event ini? Data yang dihapus tidak bisa dikembalikan.
            </p>
          </div>
        </div>

        <div className="px-5 py-4">
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              className="inline-flex h-11 items-center justify-center rounded-lg border border-[#CDD5E8] bg-white px-5 text-sm font-bold text-[#4E5363] transition hover:bg-[#F6F8FC]"
              onClick={onCancel}
              disabled={isDeleting}
            >
              Batal
            </button>
            <button
              type="button"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#DC1717] px-5 text-sm font-bold text-white shadow-[0_12px_24px_rgba(220,23,23,0.18)] transition hover:bg-[#B91212] disabled:cursor-not-allowed disabled:opacity-70"
              onClick={onConfirm}
              disabled={isDeleting}
            >
              <Trash2 className="h-4 w-4" strokeWidth={2.5} />
              {isDeleting ? 'Menghapus...' : 'Hapus Event'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

const formatShortDate = (value) => {
  if (!value) return 'Segera'

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
  }).format(new Date(value))
}

const getDateValue = (value) => {
  if (!value) return null

  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return null

  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

const addDays = (date, amount) => {
  const nextDate = new Date(date)
  nextDate.setDate(nextDate.getDate() + amount)
  return nextDate
}

const getDateKey = (value) => {
  const date = getDateValue(value)
  if (!date) return ''

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

const getEventScheduleDate = (event) => event?.tanggalMulai || event?.tanggal || event?.date

const getRegistrationEndDate = (event) => event?.pendaftaranSelesai || event?.batasPendaftaran || event?.registrationEndDate

const getEventName = (event) => event?.namaKegiatan || event?.name || event?.title || 'Kegiatan'

const getEventQuota = (event) => Number(event?.kuotaPeserta ?? event?.kuota ?? event?.quota ?? 0)

const getEventRegistrantCount = (event) => Number(event?.jumlahPendaftar ?? event?.pendaftar ?? event?.registrants ?? event?.pendaftaranList?.length ?? 0)

const getDaysFromToday = (value) => {
  const today = getDateValue(new Date())
  const date = getDateValue(value)

  if (!today || !date) return null

  return Math.round((date - today) / 86400000)
}

const getRelativeDayLabel = (days) => {
  if (days === 0) return 'Hari ini'
  if (days === 1) return '1 hari lagi'
  return `${days} hari lagi`
}

const formatNotificationTime = (value) => {
  const createdAt = new Date(value)
  if (Number.isNaN(createdAt.getTime())) return 'Baru saja'

  const diffMinutes = Math.max(Math.floor((Date.now() - createdAt.getTime()) / 60000), 0)
  if (diffMinutes < 1) return 'Baru saja'
  if (diffMinutes < 60) return `${diffMinutes} menit lalu`

  const diffHours = Math.floor(diffMinutes / 60)
  if (diffHours < 24) return `${diffHours} jam lalu`

  const diffDays = Math.floor(diffHours / 24)
  if (diffDays === 1) return 'Kemarin'
  return `${diffDays} hari lalu`
}

const buildEventNotifications = (events) => {
  const notifications = []

  events.forEach((event) => {
    const eventName = getEventName(event)
    const registrationDaysLeft = getDaysFromToday(getRegistrationEndDate(event))
    const eventDaysLeft = getDaysFromToday(getEventScheduleDate(event))
    const quota = getEventQuota(event)
    const registrants = getEventRegistrantCount(event)

    if ([3, 1].includes(registrationDaysLeft)) {
      notifications.push({
        id: `registration-close-${event.id}-${registrationDaysLeft}`,
        title: registrationDaysLeft === 3 ? 'Pendaftaran hampir ditutup' : 'Pendaftaran ditutup besok',
        message: `Pendaftaran ${eventName} akan ditutup dalam ${getRelativeDayLabel(registrationDaysLeft).toLowerCase()}.`,
        time: getRelativeDayLabel(registrationDaysLeft),
        tone: registrationDaysLeft === 3 ? 'amber' : 'red',
      })
    }

    if ([3, 2, 1].includes(eventDaysLeft)) {
      notifications.push({
        id: `event-start-${event.id}-${eventDaysLeft}`,
        title: 'Kegiatan segera dimulai',
        message: `${eventName} akan mulai dalam ${getRelativeDayLabel(eventDaysLeft).toLowerCase()}.`,
        time: getRelativeDayLabel(eventDaysLeft),
        tone: eventDaysLeft === 1 ? 'purple' : 'blue',
      })
    }

    if (quota > 0 && registrants >= quota) {
      notifications.push({
        id: `quota-full-${event.id}`,
        title: 'Kuota peserta penuh',
        message: `${eventName} sudah mencapai ${registrants} dari ${quota} kuota peserta.`,
        time: 'Sekarang',
        tone: 'red',
      })
    } else if (quota > 0 && registrants >= Math.ceil(quota * 0.5)) {
      notifications.push({
        id: `quota-half-${event.id}`,
        title: 'Kuota mencapai 50%',
        message: `${eventName} sudah mencapai ${registrants} dari ${quota} kuota peserta.`,
        time: 'Sekarang',
        tone: 'green',
      })
    }
  })

  return notifications
}

const getInitial = (name) => (name || 'K').trim().charAt(0).toUpperCase()

const getRegistrantName = (registrant) => registrant?.namaMahasiswa || registrant?.nama || registrant?.name || registrant?.user?.name || 'Peserta'

const getRegistrantKey = (registrant, fallbackKey) => registrant?.pendaftaranId || registrant?.id || registrant?.mahasiswaId || fallbackKey

const eventIconStyles = [
  { icon: Trophy, className: 'bg-[#0D329D] text-white' },
  { icon: Code2, className: 'bg-[#FF7048] text-white' },
  { icon: ClipboardList, className: 'bg-[#F0428B] text-white' },
  { icon: CalendarDays, className: 'bg-[#63D5C5] text-white' },
  { icon: UsersRound, className: 'bg-[#6B43E8] text-white' },
]

const eventIconStylesByCategory = {
  SEMINAR: eventIconStyles[0],
  BOOTCAMP: eventIconStyles[1],
  LOMBA: eventIconStyles[2],
  KEPANITIAAN: eventIconStyles[3],
}

const getEventIconStyle = (event, fallbackIndex = 0) => {
  const category = String(event?.kategori || event?.category || '').trim().toUpperCase()
  return eventIconStylesByCategory[category] || eventIconStyles[fallbackIndex % eventIconStyles.length]
}

function DashboardHero() {
  return (
    <section className="relative min-h-[224px] overflow-hidden rounded-[12px] bg-[#5368EA] px-8 py-7 text-white shadow-[0_18px_38px_rgba(83,104,234,0.22)]">
      <span className="absolute right-24 top-[-70px] h-52 w-52 rounded-full bg-white/10" />
      <span className="absolute bottom-[-90px] right-4 h-64 w-64 rounded-full border border-white/15" />
      <span className="absolute bottom-0 right-12 hidden h-[150px] w-[112px] rounded-t-[60px] bg-white/20 lg:block" />
      <img
        src={iconEO}
        alt=""
        className="pointer-events-none absolute bottom-[-70px] right-20 hidden h-[400px] w-auto select-none object-contain lg:block xl:right-28"
        aria-hidden="true"
      />
      <div className="relative z-10 max-w-[640px] pl-5 pt-12">
        <p className="max-w-[620px] text-[15px] font-semibold leading-relaxed text-white/85">
          Publikasikan kegiatan dalam satu platform terpusat,
          <br />
          sehingga mahasiswa Telkom University dapat menemukan informasi
          <br />
          acara dan perlombaan dengan lebih cepat.
        </p>
      </div>
    </section>
  )
}

function EventQuickCards({ events, isLoading, selectedEventId = '', onSelectEvent }) {
  const [startIndex, setStartIndex] = useState(0)
  const pageSize = 4
  const realEvents = events.map((event) => ({ ...event, isDefault: false }))
  const sourceEvents = realEvents
  const visibleEvents = sourceEvents.slice(startIndex, startIndex + pageSize)
  const totalEvents = sourceEvents.length
  const canGoPrevious = startIndex > 0
  const canGoNext = startIndex + pageSize < totalEvents

  useEffect(() => {
    setStartIndex((currentStartIndex) => {
      if (currentStartIndex < totalEvents) return currentStartIndex
      return Math.max(totalEvents - pageSize, 0)
    })
  }, [totalEvents])

  return (
    <section className="mt-7">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h3 className="text-[22px] font-bold text-[#202433]">Kegiatan Terbaru</h3>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!canGoPrevious}
            onClick={() => setStartIndex((currentStartIndex) => Math.max(currentStartIndex - pageSize, 0))}
            className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-white text-[#5368EA] shadow-[0_10px_24px_rgba(83,104,234,0.08)] transition hover:-translate-y-0.5 hover:bg-[#5368EA] hover:text-white hover:shadow-[0_14px_28px_rgba(83,104,234,0.22)] disabled:cursor-not-allowed disabled:text-[#C4C9D6] disabled:shadow-none disabled:hover:translate-y-0 disabled:hover:bg-white"
            aria-label="Lihat kegiatan sebelumnya"
          >
            <ChevronLeft className="h-5 w-5" strokeWidth={2.5} />
          </button>
          <button
            type="button"
            disabled={!canGoNext}
            onClick={() => setStartIndex((currentStartIndex) => Math.min(currentStartIndex + pageSize, Math.max(totalEvents - pageSize, 0)))}
            className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-white text-[#5368EA] shadow-[0_10px_24px_rgba(83,104,234,0.08)] transition hover:-translate-y-0.5 hover:bg-[#5368EA] hover:text-white hover:shadow-[0_14px_28px_rgba(83,104,234,0.22)] disabled:cursor-not-allowed disabled:text-[#C4C9D6] disabled:shadow-none disabled:hover:translate-y-0 disabled:hover:bg-white"
            aria-label="Lihat kegiatan berikutnya"
          >
            <ChevronRight className="h-5 w-5" strokeWidth={2.5} />
          </button>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {!isLoading && visibleEvents.length === 0 ? (
          <div className="rounded-[12px] bg-white px-4 py-8 text-center text-sm font-semibold text-[#A0A6B7] shadow-[0_14px_28px_rgba(41,49,91,0.08)] sm:col-span-2 xl:col-span-4">
            Belum ada kegiatan. Tambahkan kegiatan pertama untuk mulai melihat data.
          </div>
        ) : null}

        {visibleEvents.map((event, index) => {
          const iconStyle = getEventIconStyle(event, index)
          const Icon = iconStyle.icon
          const isSelected = !event.isDefault && String(selectedEventId) === String(event.id)

          return (
            <button
              key={event.id || `${event.namaKegiatan}-${index}`}
              type="button"
              className={`min-h-[138px] rounded-[12px] bg-white px-4 py-5 text-center shadow-[0_14px_28px_rgba(41,49,91,0.08)] transition ${
                event.isDefault ? 'cursor-default' : 'hover:-translate-y-1 hover:shadow-[0_18px_34px_rgba(41,49,91,0.12)]'
              } ${isSelected ? 'ring-2 ring-[#5368EA]' : ''}`}
              onClick={() => {
                if (event.isDefault) return
                onSelectEvent?.(event.id)
              }}
              disabled={event.isDefault}
            >
              <div className={`mx-auto flex h-12 w-12 items-center justify-center rounded-[12px] ${iconStyle.className}`}>
                <Icon className="h-6 w-6" strokeWidth={2.4} />
              </div>
              <h4 className="mt-4 line-clamp-2 text-[14px] font-black leading-tight text-[#202433]">
                {isLoading ? 'Memuat kegiatan' : event.namaKegiatan || event.name || 'Kegiatan'}
              </h4>
            </button>
          )
        })}
      </div>
    </section>
  )
}

function ScheduleCalendar({ events }) {
  const today = getDateValue(new Date())
  const [startDate, setStartDate] = useState(today)
  const [selectedDate, setSelectedDate] = useState(today)
  const visibleDays = Array.from({ length: 5 }, (_, index) => addDays(startDate, index))
  const selectedDateKey = getDateKey(selectedDate)
  const dayFormatter = new Intl.DateTimeFormat('id-ID', { weekday: 'short' })
  const fullMonthFormatter = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' })
  const calendarEvents = events
  const agendaEndDate = addDays(selectedDate, visibleDays.length - 1)
  const agendaStartKey = getDateKey(selectedDate)
  const agendaEndKey = getDateKey(agendaEndDate)
  const scheduleEvents = calendarEvents
    .filter((event) => {
      const eventDateKey = getDateKey(getEventScheduleDate(event))
      return eventDateKey && eventDateKey >= agendaStartKey && eventDateKey <= agendaEndKey
    })
    .sort((firstEvent, secondEvent) => getDateValue(getEventScheduleDate(firstEvent)) - getDateValue(getEventScheduleDate(secondEvent)))
  const eventDateKeys = new Set(calendarEvents.map((event) => getDateKey(getEventScheduleDate(event))).filter(Boolean))
  const firstVisibleMonth = fullMonthFormatter.format(visibleDays[0])
  const lastVisibleMonth = fullMonthFormatter.format(visibleDays[visibleDays.length - 1])
  const calendarRangeLabel = firstVisibleMonth === lastVisibleMonth ? firstVisibleMonth : `${firstVisibleMonth} - ${lastVisibleMonth}`

  const handleShiftDays = (amount) => {
    setStartDate((currentStartDate) => {
      const nextStartDate = addDays(currentStartDate, amount)
      setSelectedDate(nextStartDate)
      return nextStartDate
    })
  }

  return (
    <section>
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-[22px] font-bold text-[#202433]">Kalender</h3>
          <p className="mt-1 text-xs font-bold text-[#A0A6B7]">{calendarRangeLabel}</p>
        </div>
        <div className="flex items-center gap-1 text-[#202433]">
          <button type="button" className="rounded-lg p-1 transition hover:bg-[#F2F4FF]" onClick={() => handleShiftDays(-5)} aria-label="Lihat 5 hari sebelumnya">
            <ChevronLeft className="h-4 w-4" strokeWidth={2.5} />
          </button>
          <button type="button" className="rounded-lg p-1 transition hover:bg-[#F2F4FF]" onClick={() => handleShiftDays(5)} aria-label="Lihat 5 hari berikutnya">
            <ChevronRight className="h-4 w-4" strokeWidth={2.5} />
          </button>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between gap-2">
        {visibleDays.map((day) => {
          const dateKey = getDateKey(day)
          const isActive = dateKey === selectedDateKey
          const hasAgenda = eventDateKeys.has(dateKey)

          return (
          <button
            key={dateKey}
            type="button"
            className={`flex min-h-[86px] flex-1 flex-col items-center justify-center rounded-xl text-center transition ${
              isActive ? 'bg-[#5368EA] text-white shadow-[0_14px_26px_rgba(83,104,234,0.28)]' : 'bg-[#F7F8FF] text-[#202433] hover:bg-[#EEF1FF]'
            }`}
            onClick={() => setSelectedDate(day)}
          >
            <span className="text-xs font-black">{dayFormatter.format(day)}</span>
            <span className="mt-2 text-lg font-black">{day.getDate()}</span>
            <span className={`mt-2 h-1.5 w-1.5 rounded-full ${isActive ? 'bg-white' : hasAgenda ? 'bg-[#F5BB3B]' : 'bg-transparent'}`} />
          </button>
          )
        })}
      </div>

      <div className="mt-6 rounded-[12px] bg-[#F7F8FF] p-4">
        <p className="text-xs font-black uppercase tracking-wide text-[#A0A6B7]">Agenda dekat</p>
        {scheduleEvents.length === 0 ? (
          <p className="mt-4 rounded-xl bg-white px-4 py-3 text-xs font-bold text-[#A0A6B7]">Tidak ada agenda dalam 5 hari dari tanggal ini.</p>
        ) : null}
        {scheduleEvents.slice(0, 2).map((event) => (
          <div key={`agenda-${event.id}`} className="mt-4 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-white text-[#5368EA]">
              <CalendarDays className="h-5 w-5" strokeWidth={2.4} />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-black text-[#202433]">{event.namaKegiatan || event.name || 'Kegiatan'}</p>
              <p className="mt-0.5 text-xs font-bold text-[#A0A6B7]">{formatShortDate(getEventScheduleDate(event))}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

function ParticipantsPanel({ events, onViewAll }) {
  const participantRows = events.flatMap((event) => {
    const eventName = event.namaKegiatan || event.name || 'Kegiatan'
    const registrants = event.pendaftaranList || event.registrantsList || event.pendaftarList || []

    return registrants.map((registrant, index) => ({
      id: getRegistrantKey(registrant, `${event.id}-${index}`),
      name: getRegistrantName(registrant),
      activity: eventName,
      status: registrant.status || registrant.statusPendaftaran || 'PENDING',
    }))
  })
  const visibleParticipants = participantRows.slice(0, 3)

  return (
    <section className="mt-8">
      <div className="flex items-center justify-between">
        <h3 className="text-[22px] font-bold text-[#202433]">Participant</h3>
        <button
          type="button"
          className="h-8 rounded-lg bg-[#F0F2FF] px-4 text-xs font-black text-[#5368EA]"
          onClick={onViewAll}
        >
          Lihat Semua
        </button>
      </div>

      <div className="mt-5 space-y-4 rounded-[12px] bg-[#F7F8FF] p-4">
        {visibleParticipants.length === 0 ? (
          <p className="rounded-xl bg-white px-4 py-3 text-xs font-bold text-[#A0A6B7]">Belum ada participant.</p>
        ) : null}

        {visibleParticipants.map((participant, index) => (
          <div key={`${participant.id}-${participant.name}`} className="flex items-center gap-3">
            <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-sm font-black text-white ${index % 2 === 0 ? 'bg-[#22B8CF]' : 'bg-[#F27B91]'}`}>
              {getInitial(participant.name)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-black text-[#202433]">{participant.name}</p>
              <p className="truncate text-xs font-bold text-[#A0A6B7]">Daftar: {participant.activity}</p>
            </div>
            <span className="flex h-9 min-w-9 items-center justify-center rounded-full bg-white px-2 text-xs font-black text-[#5368EA]">
              {participant.status === 'DITERIMA' ? 'OK' : participant.status === 'DITOLAK' ? 'NO' : '...'}
            </span>
          </div>
        ))}
      </div>
    </section>
  )
}

function DashboardEOPage() {
  const navigate = useNavigate()
  const [organizerName, setOrganizerName] = useState(getStoredUser()?.name || 'Event Organizer')
  const [events, setEvents] = useState([])
  const [isLoadingEvents, setIsLoadingEvents] = useState(true)
  const [eventsError, setEventsError] = useState('')
  const [toastMessage, setToastMessage] = useState('')
  const [eventToDelete, setEventToDelete] = useState(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [selectedEventId, setSelectedEventId] = useState('')
  const [isNotificationOpen, setIsNotificationOpen] = useState(false)
  const [storedNotifications, setStoredNotifications] = useState(() => getStoredNotifications())

  const handleCreateActivity = () => {
    navigate('/event-organizer/kegiatan/tambah')
  }

  useEffect(() => {
    const storedToastMessage = sessionStorage.getItem(EO_TOAST_STORAGE_KEY)

    if (storedToastMessage) {
      setToastMessage(storedToastMessage)
      sessionStorage.removeItem(EO_TOAST_STORAGE_KEY)
    }

    const token = localStorage.getItem('token')

    if (!token) {
      navigate('/login', { replace: true })
      return
    }

    checkAuth(token)
      .then((user) => {
        if (user.role !== 'EVENT_ORGANIZER') {
          navigate('/dashboard', { replace: true })
          return
        }

        localStorage.setItem('user', JSON.stringify(user))
        setOrganizerName(user.name || 'Event Organizer')

        return getKegiatanList()
      })
      .then(async (kegiatan) => {
        if (kegiatan) {
          const kegiatanWithRegistrantCounts = await Promise.all(
            kegiatan.map(async (event) => {
              try {
                const pendaftaranList = await getKegiatanPendaftaranList(event.id)
                return {
                  ...event,
                  jumlahPendaftar: pendaftaranList.length,
                  pendaftaranList,
                }
              } catch {
                return event
              }
            }),
          )

          setEvents(kegiatanWithRegistrantCounts)
        }
      })
      .catch((error) => {
        if (error.message?.toLowerCase().includes('sesi') || error.message?.toLowerCase().includes('token')) {
          localStorage.removeItem('token')
          localStorage.removeItem('user')
          navigate('/login', { replace: true })
          return
        }

        setEventsError(error.message || 'Gagal memuat data kegiatan. Pastikan backend berjalan dan token masih valid.')
      })
      .finally(() => {
        setIsLoadingEvents(false)
      })
  }, [navigate])

  const handleAskDeleteKegiatan = (id) => {
    const selectedEvent = events.find((event) => event.id === id)
    setEventToDelete(selectedEvent || { id })
  }

  const handleCancelDelete = () => {
    if (isDeleting) return
    setEventToDelete(null)
  }

  const handleConfirmDelete = async () => {
    if (!eventToDelete?.id) return

    try {
      setIsDeleting(true)
      await deleteKegiatan(eventToDelete.id)
      setEvents((currentEvents) => currentEvents.filter((event) => event.id !== eventToDelete.id))
      setSelectedEventId((currentSelectedEventId) => (currentSelectedEventId === eventToDelete.id ? '' : currentSelectedEventId))
      setEventToDelete(null)
      setToastMessage('Kegiatan berhasil dihapus.')
      const notification = addStoredNotification({
        title: 'Kegiatan dihapus',
        message: `${getEventName(eventToDelete)} berhasil dihapus dari daftar kegiatan.`,
        tone: 'red',
        type: 'kegiatan-deleted',
      })
      setStoredNotifications((currentNotifications) => [notification, ...currentNotifications].slice(0, 30))
    } catch (error) {
      setEventsError(error.message || 'Gagal menghapus kegiatan.')
    } finally {
      setIsDeleting(false)
    }
  }

  useEffect(() => {
    if (!toastMessage) return undefined

    const timeoutId = window.setTimeout(() => setToastMessage(''), 3500)
    return () => window.clearTimeout(timeoutId)
  }, [toastMessage])

  const totalKegiatan = events.length
  const totalKegiatanAktif = events.filter((event) => event.statusPublikasi === 'AKTIF' || event.status === 'AKTIF').length
  const totalDraft = events.filter((event) => event.statusPublikasi === 'DRAFT' || event.status === 'DRAFT').length
  const participantPanelEvents = selectedEventId ? events.filter((event) => String(event.id) === String(selectedEventId)) : events
  const notificationItems = [
    ...storedNotifications.map((item) => ({
      ...item,
      time: formatNotificationTime(item.createdAt),
    })),
    ...buildEventNotifications(events),
  ].slice(0, 20)

  const handleClearNotifications = () => {
    clearStoredNotifications()
    setStoredNotifications([])
  }

  return (
    <EOLayout title="Kegiatan Event Organizer" organizerName={organizerName} lockViewport>
      <Toast message={toastMessage} onClose={() => setToastMessage('')} />
      <DeleteConfirmationModal event={eventToDelete} isDeleting={isDeleting} onCancel={handleCancelDelete} onConfirm={handleConfirmDelete} />

      <div className="grid h-full min-h-0 gap-0 overflow-hidden xl:grid-cols-[minmax(0,1fr)_338px]">
        <div className="min-h-0 overflow-y-auto bg-[#F4F3FC] px-5 py-6 lg:px-10 lg:py-9">
          <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex h-14 w-full max-w-[480px] items-center rounded-[12px] bg-white px-5 shadow-[0_12px_28px_rgba(41,49,91,0.06)]">
              <input
                type="text"
                placeholder="Cari kegiatan..."
                className="h-full min-w-0 flex-1 bg-transparent text-sm font-medium text-[#202433] outline-none placeholder:text-[#B0B5C5]"
              />
              <Search className="h-6 w-6 text-[#5368EA]" strokeWidth={2.4} />
            </div>

            <button
              type="button"
              onClick={handleCreateActivity}
              className="inline-flex h-14 items-center justify-center gap-2 rounded-lg bg-[#5368EA] px-6 text-sm font-extrabold text-white shadow-[0_14px_28px_rgba(83,104,234,0.25)] transition hover:-translate-y-0.5 hover:bg-[#0D329D]"
            >
              <CalendarPlus className="h-5 w-5" strokeWidth={2.4} />
              Tambah Kegiatan
              <ChevronRight className="h-4 w-4 rotate-90" strokeWidth={2.6} />
            </button>
          </div>

          <DashboardHero />
          <EventQuickCards
            events={events}
            isLoading={isLoadingEvents}
            selectedEventId={selectedEventId}
            onSelectEvent={(id) => setSelectedEventId((currentId) => (currentId === id ? '' : id))}
          />

          <div className="mt-8">
            <EOEventsTable events={events} selectedEventId={selectedEventId} isLoading={isLoadingEvents} errorMessage={eventsError} onDelete={handleAskDeleteKegiatan} />
          </div>
        </div>

        <aside className="hidden h-screen overflow-hidden bg-white px-5 py-6 lg:px-8 lg:py-9 xl:block">
          <div className="mb-10 flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <button type="button" onClick={() => navigate('/event-organizer/profil')} className="flex h-10 w-10 items-center justify-center rounded-full text-[#5368EA] transition hover:bg-[#F2F4FF]" aria-label="Pengaturan">
                <Settings className="h-5 w-5" strokeWidth={2.4} />
              </button>
              <button type="button" onClick={() => setIsNotificationOpen((value) => !value)} className="relative flex h-10 w-10 items-center justify-center rounded-full text-[#5368EA] transition hover:bg-[#F2F4FF]" aria-label="Notifikasi">
                <Bell className="h-5 w-5" strokeWidth={2.4} />
                {notificationItems.length > 0 ? <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#FF7048]" /> : null}
              </button>
            </div>
            <button type="button" className="flex items-center gap-3 text-right" onClick={() => navigate('/event-organizer/profil')}>
              <span className="hidden sm:block">
                <span className="block max-w-[150px] truncate text-sm font-black text-[#202433]">{organizerName}</span>
                <span className="block text-xs font-bold text-[#A0A6B7]">Lihat profil</span>
              </span>
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F2C14E] text-white shadow-[0_12px_26px_rgba(242,193,78,0.24)]">
                <UserRound className="h-6 w-6" strokeWidth={2.3} />
              </span>
            </button>
          </div>

          <ScheduleCalendar events={events} />
          <ParticipantsPanel events={participantPanelEvents} onViewAll={() => navigate('/event-organizer/pendaftaran')} />

          <section className="mt-8">
            <div className="flex items-center justify-between">
              <h3 className="text-[22px] font-bold text-[#202433]">Siap Dikelola</h3>
            </div>
            <div className="mt-5 grid grid-cols-3 gap-3">
              {[
                { label: 'Total', value: totalKegiatan, icon: Sparkles },
                { label: 'Aktif', value: totalKegiatanAktif, icon: CheckCircle2 },
                { label: 'Draft', value: totalDraft, icon: ClipboardList },
              ].map((item) => (
                <article key={item.label} className="rounded-xl bg-[#F7F8FF] p-3 text-center">
                  <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#5368EA]">
                    <item.icon className="h-5 w-5" strokeWidth={2.4} />
                  </div>
                  <p className="mt-3 text-[22px] font-black leading-none text-[#202433]">{item.value}</p>
                  <p className="mt-1 truncate text-[10px] font-bold text-[#A0A6B7]">{item.label}</p>
                </article>
              ))}
            </div>
          </section>
        </aside>
      </div>

      <NotificationPanel
        isOpen={isNotificationOpen}
        onClose={() => setIsNotificationOpen(false)}
        items={notificationItems}
        onClear={handleClearNotifications}
      />
    </EOLayout>
  )
}

function NotificationPanel({ isOpen, onClose, items, onClear }) {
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
          <div className="flex items-center gap-2">
            {items.length > 0 ? (
              <button type="button" onClick={onClear} className="h-8 rounded-[8px] bg-[#F4F3FC] px-3 text-[11px] font-bold text-[#5368EA]">
                Hapus
              </button>
            ) : null}
            <button type="button" onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#F4F3FC] text-[#596174]" aria-label="Tutup notifikasi">
              <X className="h-4 w-4" strokeWidth={2.5} />
            </button>
          </div>
        </div>

        <div className="max-h-[430px] overflow-y-auto px-3 py-3">
          {items.length === 0 ? (
            <div className="rounded-[10px] px-3 py-10 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#F0F3FF] text-[#5368EA]">
                <Bell className="h-5 w-5" strokeWidth={2.4} />
              </div>
              <p className="mt-3 text-sm font-bold text-[#202433]">Belum ada notifikasi</p>
              <p className="mt-1 text-xs font-semibold leading-relaxed text-[#8B93A6]">
                Pembaruan kegiatan akan muncul di sini setelah ada aktivitas dari backend.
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

export default DashboardEOPage
