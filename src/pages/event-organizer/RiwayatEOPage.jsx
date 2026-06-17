import { Archive, Award, CalendarDays, ChevronRight, Clock3, Mail, MapPin, Phone, Search, TrendingUp, Trophy, UserRound, Users, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { checkAuth } from '../../services/authService'
import { getRiwayatEOPeserta } from '../../services/pendaftaranService'
import EOLayout from './components/EOLayout'

const completedEventsKey = 'takhunter:eo-completed-events'
const categoryColors = ['#5368EA', '#22B8CF', '#16A34A', '#F2B436', '#F05E78', '#8A4FEA']

const getStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem('user')) || null
  } catch {
    return null
  }
}

const getCompletedEvents = () => {
  try {
    const value = JSON.parse(localStorage.getItem(completedEventsKey) || '[]')
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}

const formatDate = (value) => {
  if (!value) return '-'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '-'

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

const formatCategory = (value) => {
  const category = String(value || '').replace(/_/g, ' ').toLowerCase()
  if (!category) return '-'

  return category
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

const getRegistrantName = (registrant) =>
  registrant?.namaMahasiswa || registrant?.nama || registrant?.name || registrant?.mahasiswa?.name || registrant?.mahasiswa?.nama || '-'
const getRegistrantNim = (registrant) => registrant?.nim || registrant?.mahasiswa?.nim || '-'
const getRegistrantProgram = (registrant) =>
  registrant?.programStudi || registrant?.prodi || registrant?.jurusan || registrant?.mahasiswa?.programStudi || registrant?.mahasiswa?.prodi || '-'
const getRegistrantEmail = (registrant) => registrant?.email || registrant?.mahasiswa?.email || '-'
const getRegistrantPhone = (registrant) =>
  registrant?.nomorWhatsApp || registrant?.noWhatsapp || registrant?.phone || registrant?.mahasiswa?.nomorWhatsApp || '-'

const getMatchedParticipants = (event, query) => {
  const normalizedQuery = query.trim().toLowerCase()
  if (!normalizedQuery) return []

  return (event.peserta || []).filter((participant) =>
    [
      getRegistrantName(participant),
      getRegistrantNim(participant),
      getRegistrantProgram(participant),
      getRegistrantEmail(participant),
      getRegistrantPhone(participant),
    ].some((value) => String(value || '').toLowerCase().includes(normalizedQuery)),
  )
}

const getHistoryAnalytics = (events) => {
  const totalEvents = events.length
  const totalParticipants = events.reduce((total, event) => total + (event.peserta?.length || 0), 0)
  const totalTak = events.reduce((total, event) => total + Number(event.poinTak || 0), 0)
  const averageParticipants = totalEvents ? Math.round(totalParticipants / totalEvents) : 0
  const acceptedParticipants = events.reduce(
    (total, event) => total + (event.peserta || []).filter((participant) => String(participant.status || '').toUpperCase() === 'DITERIMA').length,
    0,
  )
  const acceptedRate = totalParticipants ? Math.round((acceptedParticipants / totalParticipants) * 100) : 0

  const categoryMap = events.reduce((result, event) => {
    const category = formatCategory(event.kategori)
    result.set(category, (result.get(category) || 0) + 1)
    return result
  }, new Map())
  const categories = Array.from(categoryMap.entries()).map(([label, count], index) => ({
    label,
    count,
    color: categoryColors[index % categoryColors.length],
  }))

  const monthLabels = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
  const monthly = monthLabels.map((label, index) => ({
    label,
    count: events.filter((event) => {
      const date = new Date(event.completedAt || event.tanggalSelesai || event.tanggal)
      return !Number.isNaN(date.getTime()) && date.getMonth() === index
    }).length,
  }))

  return {
    totalEvents,
    totalParticipants,
    totalTak,
    averageParticipants,
    acceptedRate,
    categories,
    monthly,
  }
}

const createDummyParticipants = (prefix, programs) =>
  [
    ['Alya Maharani', '1301223011', programs[0], 'alya@student.telkomuniversity.ac.id', '081234560011'],
    ['Bima Pratama', '1301223022', programs[1], 'bima@student.telkomuniversity.ac.id', '081234560022'],
    ['Nadia Fitri', '1301223033', programs[2], 'nadia@student.telkomuniversity.ac.id', '081234560033'],
    ['Rizky Ananda', '1301223044', programs[3], 'rizky@student.telkomuniversity.ac.id', '081234560044'],
    ['Dewi Lestari', '1301223055', programs[0], 'dewi@student.telkomuniversity.ac.id', '081234560055'],
    ['Farhan Maulana', '1301223066', programs[1], 'farhan@student.telkomuniversity.ac.id', '081234560066'],
  ].map(([namaMahasiswa, nim, programStudi, email, nomorWhatsApp], index) => ({
    id: `${prefix}-${index + 1}`,
    namaMahasiswa,
    nim,
    programStudi,
    email,
    nomorWhatsApp,
    status: index % 5 === 3 ? 'DITOLAK' : 'DITERIMA',
  }))

const dummyHistoryEvents = [
  {
    id: 'history-intelecta-cup',
    namaKegiatan: 'Intelecta Cup',
    kategori: 'LOMBA',
    tanggal: '2026-06-12',
    tanggalMulai: '2026-06-10',
    tanggalSelesai: '2026-06-12',
    waktu: '09:00',
    lokasi: 'Aula Fakultas Informatika',
    poinTak: 20,
    completedAt: '2026-06-12T10:00:00.000Z',
    peserta: createDummyParticipants('history-intelecta', ['S1 Informatika', 'S1 Sistem Informasi', 'S1 Rekayasa Perangkat Lunak', 'S1 Data Sains']),
  },
  {
    id: 'history-seminar-karier',
    namaKegiatan: 'Seminar Karier',
    kategori: 'SEMINAR',
    tanggal: '2026-06-09',
    tanggalMulai: '2026-06-09',
    tanggalSelesai: '2026-06-09',
    waktu: '13:00',
    lokasi: 'Auditorium GKU',
    poinTak: 8,
    completedAt: '2026-06-09T09:30:00.000Z',
    peserta: createDummyParticipants('history-seminar', ['S1 Manajemen', 'S1 Akuntansi', 'S1 Administrasi Bisnis', 'S1 Ilmu Komunikasi']),
  },
  {
    id: 'history-bootcamp-web',
    namaKegiatan: 'Bootcamp Web Development',
    kategori: 'BOOTCAMP',
    tanggal: '2026-06-05',
    tanggalMulai: '2026-06-03',
    tanggalSelesai: '2026-06-05',
    waktu: '08:30',
    lokasi: 'Lab Programming FIT',
    poinTak: 15,
    completedAt: '2026-06-05T11:20:00.000Z',
    peserta: createDummyParticipants('history-bootcamp', ['S1 Informatika', 'S1 Sistem Informasi', 'S1 Sistem Komputer', 'S1 Rekayasa Perangkat Lunak']),
  },
  {
    id: 'history-webinar-uiux',
    namaKegiatan: 'Webinar UI/UX Career Path',
    kategori: 'WEBINAR',
    tanggal: '2026-05-29',
    tanggalMulai: '2026-05-29',
    tanggalSelesai: '2026-05-29',
    waktu: '19:00',
    lokasi: 'Zoom Meeting',
    poinTak: 5,
    completedAt: '2026-05-29T13:10:00.000Z',
    peserta: createDummyParticipants('history-webinar', ['S1 Desain Komunikasi Visual', 'S1 Informatika', 'S1 Ilmu Komunikasi', 'S1 Digital Public Relations']),
  },
  {
    id: 'history-kepanitiaan-expo',
    namaKegiatan: 'Kepanitiaan Expo Himpunan',
    kategori: 'KEPANITIAAN',
    tanggal: '2026-05-20',
    tanggalMulai: '2026-05-18',
    tanggalSelesai: '2026-05-20',
    waktu: '07:30',
    lokasi: 'Telkom University Landmark Tower',
    poinTak: 12,
    completedAt: '2026-05-20T12:00:00.000Z',
    peserta: createDummyParticipants('history-kepanitiaan', ['S1 Manajemen', 'S1 Ilmu Komunikasi', 'S1 Akuntansi', 'S1 Teknik Industri']),
  },
]

function groupByKegiatan(items) {
  const groups = new Map()

  items.forEach((item) => {
    const key = item.kegiatanId || `unknown-${item.id}`
    const currentGroup = groups.get(key) || {
      id: key,
      kegiatanId: item.kegiatanId,
      namaKegiatan: item.namaKegiatan || '-',
      kategori: item.kategori || '-',
      tanggal: item.tanggal,
      tanggalMulai: item.tanggalMulai || item.tanggal,
      tanggalSelesai: item.tanggalSelesai || item.tanggal,
      waktu: item.waktu,
      lokasi: item.lokasi,
      poinTak: item.poinTak ?? 0,
      completedAt: item.updatedAt || item.createdAt || new Date().toISOString(),
      peserta: [],
    }

    currentGroup.peserta.push(item)
    groups.set(key, currentGroup)
  })

  return Array.from(groups.values())
}

function RiwayatEOPage() {
  const navigate = useNavigate()
  const [organizerName, setOrganizerName] = useState(getStoredUser()?.name || 'Event Organizer')
  const [historyEvents, setHistoryEvents] = useState([])
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedEvent, setSelectedEvent] = useState(null)
  const [showAllParticipants, setShowAllParticipants] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    const token = localStorage.getItem('token')

    if (!token) {
      navigate('/login', { replace: true })
      return
    }

    checkAuth(token)
      .then((user) => {
        if (user.role !== 'EVENT_ORGANIZER') {
          navigate('/dashboard', { replace: true })
          return null
        }

        localStorage.setItem('user', JSON.stringify(user))
        setOrganizerName(user.name || 'Event Organizer')

        return getRiwayatEOPeserta()
      })
      .then((items) => {
        const archivedEvents = getCompletedEvents()
        const acceptedGroups = items ? groupByKegiatan(items) : []
        const archivedIds = new Set(archivedEvents.map((event) => String(event.id || event.kegiatanId)))

        const mergedEvents = [
          ...archivedEvents,
          ...acceptedGroups.filter((event) => !archivedIds.has(String(event.id || event.kegiatanId))),
        ]

        setHistoryEvents(mergedEvents.length > 0 ? mergedEvents : dummyHistoryEvents)
      })
      .catch((error) => {
        const archivedEvents = getCompletedEvents()
        setHistoryEvents(archivedEvents.length > 0 ? archivedEvents : dummyHistoryEvents)
        setErrorMessage(error.message || 'Gagal memuat riwayat peserta. Menampilkan arsip lokal.')
      })
      .finally(() => {
        setIsLoading(false)
      })
  }, [navigate])

  const filteredEvents = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    if (!query) return historyEvents

    return historyEvents.filter((event) => {
      const eventMatches = [
        event.namaKegiatan,
        event.kategori,
        event.lokasi,
      ].some((value) => String(value || '').toLowerCase().includes(query))

      return eventMatches || getMatchedParticipants(event, query).length > 0
    })
  }, [historyEvents, searchQuery])

  const analytics = useMemo(() => getHistoryAnalytics(historyEvents), [historyEvents])

  return (
    <EOLayout title="Riwayat" organizerName={organizerName}>
      <main className="min-h-screen bg-[#F4F3FC] px-5 py-6 lg:px-10 lg:py-9">
        <section className="mb-7 pt-2">
          <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h2 className="text-[21px] font-bold leading-tight text-[#202433]">Riwayat Kegiatan</h2>
              <p className="mt-1 text-[13px] font-semibold text-[#9BA2B5]">
                Arsip kegiatan yang sudah selesai beserta data pendaftar yang tersimpan.
              </p>
            </div>
            <div className="flex h-12 w-full items-center rounded-[8px] bg-white px-4 shadow-[0_12px_30px_rgba(83,104,234,0.08)] lg:w-[360px]">
              <Search className="h-5 w-5 text-[#5368EA]" strokeWidth={2.4} />
              <input
                type="text"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key !== 'Enter' || filteredEvents.length === 0) return
                  const firstEvent = filteredEvents[0]
                  setSelectedEvent(firstEvent)
                  setShowAllParticipants(getMatchedParticipants(firstEvent, searchQuery).length > 0)
                }}
                placeholder="Cari kegiatan, peserta, NIM..."
                className="h-full min-w-0 flex-1 bg-transparent px-3 text-[13px] font-semibold text-[#202433] outline-none placeholder:text-[#A7ADBC]"
              />
            </div>
          </div>

          <HistoryAnalyticsPanel analytics={analytics} displayedCount={filteredEvents.length} />
        </section>

        {errorMessage ? (
          <div className="mb-5 rounded-[8px] bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-700">
            {errorMessage}
          </div>
        ) : null}

        <section className="space-y-4">
          {isLoading ? (
            <p className="rounded-[10px] bg-white p-8 text-center text-sm font-semibold text-[#9BA2B5]">Memuat riwayat kegiatan...</p>
          ) : null}

          {!isLoading && filteredEvents.length === 0 ? (
            <p className="rounded-[10px] bg-white p-8 text-center text-sm font-semibold text-[#9BA2B5]">
              Belum ada kegiatan yang selesai.
            </p>
          ) : null}

          {!isLoading && filteredEvents.map((event) => {
            const matchedParticipants = getMatchedParticipants(event, searchQuery)

            return (
              <button
                key={event.id || event.kegiatanId || event.namaKegiatan}
                type="button"
                onClick={() => {
                  setSelectedEvent(event)
                  setShowAllParticipants(matchedParticipants.length > 0)
                }}
                className="grid w-full gap-4 rounded-[10px] bg-white p-5 text-left shadow-[0_16px_42px_rgba(31,37,64,0.07)] transition hover:-translate-y-0.5 hover:shadow-[0_20px_46px_rgba(31,37,64,0.11)] lg:grid-cols-[1fr_auto]"
              >
                <div className="min-w-0">
                  <div className="mb-3 flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#E9F9EF] px-3 py-1 text-[11px] font-extrabold text-[#16A34A]">Selesai</span>
                    <span className="rounded-full bg-[#F0F3FF] px-3 py-1 text-[11px] font-extrabold text-[#5368EA]">{formatCategory(event.kategori)}</span>
                    {matchedParticipants.length > 0 ? (
                      <span className="rounded-full bg-[#FFF4D6] px-3 py-1 text-[11px] font-extrabold text-[#916400]">
                        {matchedParticipants.length} peserta cocok
                      </span>
                    ) : null}
                  </div>
                  <h3 className="truncate text-[18px] font-bold text-[#202433]">{event.namaKegiatan}</h3>
                  <div className="mt-3 flex flex-wrap gap-4 text-xs font-bold text-[#8F96A8]">
                    <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" />{formatDate(event.tanggalMulai || event.tanggal)} - {formatDate(event.tanggalSelesai || event.tanggal)}</span>
                    <span className="inline-flex items-center gap-1.5"><Clock3 className="h-3.5 w-3.5" />{formatTime(event.waktu)}</span>
                    <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" />{event.lokasi || '-'}</span>
                  </div>
                  {matchedParticipants.length > 0 ? (
                    <p className="mt-3 truncate text-xs font-extrabold text-[#5368EA]">
                      Ditemukan: {matchedParticipants.slice(0, 3).map(getRegistrantName).join(', ')}
                    </p>
                  ) : null}
                </div>

                <div className="flex items-center gap-4 lg:justify-end">
                  <div className="rounded-[8px] bg-[#F7F8FE] px-5 py-3 text-center">
                    <p className="text-xl font-extrabold text-[#202433]">{event.peserta?.length || 0}</p>
                    <p className="text-[11px] font-extrabold text-[#A5ABBA]">Pendaftar</p>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F0F3FF] text-[#5368EA]">
                    <ChevronRight className="h-5 w-5" strokeWidth={2.5} />
                  </div>
                </div>
              </button>
            )
          })}
        </section>
      </main>

      {selectedEvent ? (
        <HistoryDetailModal
          event={selectedEvent}
          showAllParticipants={showAllParticipants}
          onToggleParticipants={() => setShowAllParticipants((value) => !value)}
          onClose={() => setSelectedEvent(null)}
        />
      ) : null}
    </EOLayout>
  )
}

function HistoryAnalyticsPanel({ analytics, displayedCount }) {
  const [activeCategory, setActiveCategory] = useState(analytics.categories[0]?.label || '')

  useEffect(() => {
    setActiveCategory((currentCategory) => {
      if (analytics.categories.some((category) => category.label === currentCategory)) return currentCategory
      return analytics.categories[0]?.label || ''
    })
  }, [analytics.categories])

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Kegiatan Selesai"
          value={analytics.totalEvents}
          helper={`${displayedCount} arsip ditampilkan`}
          icon={Archive}
          color="#5368EA"
          trend="+12%"
        />
        <MetricCard
          label="Total Pendaftar"
          value={analytics.totalParticipants}
          helper="terarsip dari seluruh kegiatan"
          icon={Users}
          color="#22B8CF"
          trend="+18%"
        />
        <MetricCard
          label="Rata-rata Peserta"
          value={analytics.averageParticipants}
          helper="per kegiatan selesai"
          icon={TrendingUp}
          color="#16A34A"
          trend="+6%"
        />
        <MetricCard
          label="Total Poin TAK"
          value={analytics.totalTak}
          helper={`${analytics.acceptedRate}% peserta diterima`}
          icon={Award}
          color="#8A4FEA"
          trend="+9%"
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-[360px_minmax(0,1fr)]">
        <section className="rounded-[12px] bg-white p-5 pb-3 shadow-[0_16px_42px_rgba(31,37,64,0.07)]">
          <div className="mb-5 flex items-start justify-between">
            <div>
              <h3 className="text-[18px] font-bold text-[#202433]">Statistik Kategori</h3>
              <p className="mt-1 text-xs font-semibold text-[#A5ABBA]">Komposisi arsip kegiatan selesai</p>
            </div>
            <Trophy className="h-5 w-5 text-[#5368EA]" strokeWidth={2.4} />
          </div>

          <div className="grid gap-5 sm:grid-cols-[190px_minmax(0,1fr)] xl:grid-cols-1">
            <InteractiveCategoryDonut
              categories={analytics.categories}
              total={analytics.totalEvents}
              activeCategory={activeCategory}
              onSelectCategory={setActiveCategory}
            />

            <div className="space-y-3">
              {analytics.categories.map((category) => (
                <button
                  key={category.label}
                  type="button"
                  onClick={() => setActiveCategory(category.label)}
                  className={`flex w-full items-center justify-between gap-3 rounded-[8px] px-3 py-2 text-left transition ${
                    activeCategory === category.label ? 'bg-[#F0F3FF] shadow-[0_10px_22px_rgba(83,104,234,0.12)]' : 'hover:bg-[#F7F8FE]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className={`h-3 w-3 shrink-0 rounded-full transition ${activeCategory === category.label ? 'scale-125' : ''}`} style={{ backgroundColor: category.color }} />
                    <p className="truncate text-xs font-extrabold text-[#596174]">{category.label}</p>
                  </div>
                  <p className="text-xs font-extrabold text-[#202433]">{category.count}</p>
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="rounded-[12px] bg-white p-5 shadow-[0_16px_42px_rgba(31,37,64,0.07)]">
          <div className="mb-5 flex items-start justify-between">
            <div>
              <h3 className="text-[18px] font-bold text-[#202433]">Tren Kegiatan Selesai</h3>
              <p className="mt-1 text-xs font-semibold text-[#A5ABBA]">Jumlah kegiatan yang selesai per bulan</p>
            </div>
            <span className="rounded-full bg-[#F0F3FF] px-3 py-1 text-[11px] font-extrabold text-[#5368EA]">2026</span>
          </div>

          <HistoryLineChart data={analytics.monthly} />
        </section>
      </div>
    </div>
  )
}

const polarToCartesian = (centerX, centerY, radius, angleInDegrees) => {
  const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180

  return {
    x: centerX + radius * Math.cos(angleInRadians),
    y: centerY + radius * Math.sin(angleInRadians),
  }
}

const describeDonutSegment = (startAngle, endAngle, outerRadius, innerRadius) => {
  const center = 100
  const safeEndAngle = endAngle
  const largeArcFlag = safeEndAngle - startAngle <= 180 ? 0 : 1
  const outerStart = polarToCartesian(center, center, outerRadius, startAngle)
  const outerEnd = polarToCartesian(center, center, outerRadius, safeEndAngle)
  const innerStart = polarToCartesian(center, center, innerRadius, startAngle)
  const innerEnd = polarToCartesian(center, center, innerRadius, safeEndAngle)

  return [
    `M ${outerStart.x} ${outerStart.y}`,
    `A ${outerRadius} ${outerRadius} 0 ${largeArcFlag} 1 ${outerEnd.x} ${outerEnd.y}`,
    `L ${innerEnd.x} ${innerEnd.y}`,
    `A ${innerRadius} ${innerRadius} 0 ${largeArcFlag} 0 ${innerStart.x} ${innerStart.y}`,
    'Z',
  ].join(' ')
}

function InteractiveCategoryDonut({ categories, total, activeCategory, onSelectCategory }) {
  const segments = categories.reduce((result, category) => {
    const currentAngle = result.currentAngle
    const percentage = total ? category.count / total : 0
    const startAngle = currentAngle
    const endAngle = currentAngle + percentage * 360

    return {
      currentAngle: endAngle,
      items: [
        ...result.items,
        {
          ...category,
          percentage,
          startAngle,
          endAngle,
          midAngle: startAngle + ((endAngle - startAngle) / 2),
        },
      ],
    }
  }, { currentAngle: 0, items: [] }).items
  const activeData = categories.find((category) => category.label === activeCategory) || categories[0]

  return (
    <div className="relative mx-auto h-[190px] w-[190px] sm:h-[220px] sm:w-[220px]">
      <svg viewBox="0 0 200 200" className="h-full w-full overflow-visible">
        <defs>
          <filter id="activeCategoryShadow" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="12" stdDeviation="8" floodColor="#1F2540" floodOpacity="0.22" />
          </filter>
        </defs>

        <circle cx="100" cy="100" r="86" fill="#EEF0F7" />

        {segments.map((segment) => {
          const isActive = segment.label === activeCategory
          const labelPoint = polarToCartesian(100, 100, isActive ? 78 : 72, segment.midAngle)
          const percentLabel = `${Math.round(segment.percentage * 100)}%`

          return (
            <g key={segment.label}>
              <path
                d={describeDonutSegment(segment.startAngle, segment.endAngle, isActive ? 98 : 90, isActive ? 48 : 50)}
                fill={segment.color}
                filter={isActive ? 'url(#activeCategoryShadow)' : undefined}
                className="cursor-pointer transition"
                onClick={() => onSelectCategory(segment.label)}
              />
              <text
                x={labelPoint.x}
                y={labelPoint.y}
                textAnchor="middle"
                dominantBaseline="middle"
                fill="#F2F4FA"
                fontSize="7.5"
                fontWeight="900"
                className="pointer-events-none select-none"
                style={{ textShadow: '0 1px 4px rgba(31,37,64,0.36)' }}
              >
                {percentLabel}
              </text>
            </g>
          )
        })}

        <circle cx="100" cy="100" r="50" fill="white" />
      </svg>

      <button
        type="button"
        onClick={() => activeData && onSelectCategory(activeData.label)}
        className="absolute left-1/2 top-1/2 flex h-[104px] w-[104px] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full bg-white text-center"
      >
        <p className="text-[30px] font-extrabold leading-none text-[#202433]">{activeData?.count || total}</p>
        <p className="mt-2 max-w-[84px] truncate text-[11px] font-extrabold text-[#A5ABBA]">{activeData?.label || 'arsip'}</p>
      </button>
    </div>
  )
}

function MetricCard({ label, value, helper, icon: Icon, color, trend }) {
  return (
    <article className="relative overflow-hidden rounded-[12px] bg-white p-5 shadow-[0_14px_34px_rgba(31,37,64,0.06)]">
      <span className="absolute left-0 top-5 h-16 w-1.5 rounded-r-full" style={{ backgroundColor: color }} />
      <div className="flex items-start justify-between gap-4 pl-4">
        <div>
          <p className="text-sm font-bold text-[#A5ABBA]">{label}</p>
          <p className="mt-2 text-[28px] font-extrabold leading-none text-[#202433]">{value}</p>
        </div>
        <div className="flex h-11 w-11 items-center justify-center rounded-[10px]" style={{ backgroundColor: `${color}16`, color }}>
          <Icon className="h-5 w-5" strokeWidth={2.4} />
        </div>
      </div>
      <div className="mt-5 flex items-center gap-2 pl-4">
        <span className="text-xs font-extrabold" style={{ color }}>{trend}</span>
        <span className="truncate text-xs font-semibold text-[#A5ABBA]">{helper}</span>
      </div>
    </article>
  )
}

function HistoryLineChart({ data }) {
  const [activeMonth, setActiveMonth] = useState(() => data.reduce((peak, item) => (item.count > peak.count ? item : peak), data[0] || { label: '-' }).label)
  const maxValue = Math.max(...data.map((item) => item.count), 1)
  const chartLeft = 58
  const chartRight = 710
  const chartWidth = chartRight - chartLeft
  const chartTop = 34
  const chartBottom = 272
  const chartHeight = chartBottom - chartTop
  const dayLabels = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']
  const points = data.map((item, index) => {
    const x = chartLeft + index * (chartWidth / Math.max(data.length - 1, 1))
    const y = chartBottom - (item.count / maxValue) * chartHeight
    return { ...item, x, y }
  })
  const linePath = points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ')
  const areaPath = `${linePath} L ${points[points.length - 1]?.x || chartLeft} ${chartBottom} L ${chartLeft} ${chartBottom} Z`
  const selectedPoint = points.find((point) => point.label === activeMonth) || points.reduce((peak, point) => (point.count > peak.count ? point : peak), points[0] || { count: 0, x: 28, y: 268, label: '-' })

  return (
    <div className="overflow-hidden">
      <svg viewBox="0 0 740 324" className="-mx-2 h-[344px] w-[calc(100%+1rem)] sm:-mx-4 sm:h-[412px] sm:w-[calc(100%+2rem)]">
        <defs>
          <linearGradient id="historyAreaGradient" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#5368EA" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#5368EA" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {dayLabels.map((label, index) => {
          const y = chartTop + index * (chartHeight / (dayLabels.length - 1))

          return (
            <g key={label}>
              <text x="14" y={y + 4} fill="#C0C5D2" fontSize="11" fontWeight="800">{label}</text>
              <line x1={chartLeft} x2={chartRight} y1={y} y2={y} stroke="#EEF0F7" strokeWidth="1" />
            </g>
          )
        })}

        {points.map((point) => (
          <line key={`grid-${point.label}`} x1={point.x} x2={point.x} y1={chartTop} y2={chartBottom} stroke="#F2F4FA" strokeWidth="1" />
        ))}

        <path d={areaPath} fill="url(#historyAreaGradient)" />
        <path d={linePath} fill="none" stroke="#5368EA" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" />

        {points.map((point) => (
          <g key={point.label} role="button" tabIndex="0" onClick={() => setActiveMonth(point.label)} onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') setActiveMonth(point.label)
          }} aria-label={`Pilih bulan ${point.label}`} className="cursor-pointer">
            <circle cx={point.x} cy={point.y} r={point.label === activeMonth ? '9' : '7'} fill="white" stroke="#5368EA" strokeWidth={point.label === activeMonth ? '4' : '3'} />
            <text x={point.x} y="310" textAnchor="middle" fill={point.label === activeMonth ? '#5368EA' : '#A5ABBA'} fontSize="12" fontWeight="800">{point.label}</text>
          </g>
        ))}

        {selectedPoint ? (
          <g>
            <rect x={Math.min(Math.max(selectedPoint.x - 42, 8), 648)} y={Math.max(selectedPoint.y - 48, 4)} width="84" height="32" rx="8" fill="#202433" />
            <text x={Math.min(Math.max(selectedPoint.x, 50), 690)} y={Math.max(selectedPoint.y - 27, 25)} textAnchor="middle" fill="white" fontSize="12" fontWeight="800">
              {selectedPoint.count} selesai
            </text>
          </g>
        ) : null}
      </svg>
      <p className="mt-0 text-center text-xs font-semibold text-[#A5ABBA]">
        Klik titik bulan untuk melihat jumlah kegiatan yang selesai pada bulan tersebut.
      </p>
    </div>
  )
}

function HistoryDetailModal({ event, showAllParticipants, onToggleParticipants, onClose }) {
  const participants = event.peserta || []
  const visibleParticipants = showAllParticipants ? participants : participants.slice(0, 4)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#171B29]/45 px-4 py-8">
      <div className="max-h-[88vh] w-full max-w-4xl overflow-hidden rounded-[10px] bg-white shadow-[0_24px_64px_rgba(23,27,41,0.25)]">
        <div className="flex items-start justify-between gap-4 border-b border-[#EEF0F7] p-6">
          <div>
            <p className="mb-2 w-fit rounded-full bg-[#E9F9EF] px-3 py-1 text-[11px] font-extrabold text-[#16A34A]">Kegiatan Selesai</p>
            <h3 className="text-xl font-bold text-[#202433]">{event.namaKegiatan}</h3>
            <p className="mt-1 text-sm font-semibold text-[#9BA2B5]">{formatCategory(event.kategori)}</p>
          </div>
          <button type="button" onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-[#F4F3FC] text-[#596174]" aria-label="Tutup detail riwayat">
            <X className="h-5 w-5" strokeWidth={2.4} />
          </button>
        </div>

        <div className="max-h-[calc(88vh-94px)] overflow-y-auto p-6">
          <div className="grid gap-3 sm:grid-cols-4">
            <DetailInfo label="Tanggal" value={`${formatDate(event.tanggalMulai || event.tanggal)} - ${formatDate(event.tanggalSelesai || event.tanggal)}`} />
            <DetailInfo label="Waktu" value={formatTime(event.waktu)} />
            <DetailInfo label="Lokasi" value={event.lokasi || '-'} />
            <DetailInfo label="Pendaftar" value={`${participants.length} orang`} />
          </div>

          <div className="mt-7 flex items-center justify-between gap-4">
            <div>
              <h4 className="text-[18px] font-bold text-[#202433]">Daftar Pendaftar</h4>
              <p className="mt-1 text-xs font-bold text-[#A5ABBA]">Data pendaftar tersimpan sebagai arsip kegiatan.</p>
            </div>
            {participants.length > 4 ? (
              <button type="button" onClick={onToggleParticipants} className="h-10 rounded-[8px] bg-[#F0F3FF] px-4 text-xs font-extrabold text-[#5368EA]">
                {showAllParticipants ? 'Tampilkan Sedikit' : 'Lihat Semua Pendaftar'}
              </button>
            ) : null}
          </div>

          <div className="mt-4 overflow-hidden rounded-[8px] border border-[#EEF0F7]">
            {visibleParticipants.length === 0 ? (
              <p className="p-6 text-center text-sm font-semibold text-[#A5ABBA]">Belum ada pendaftar tersimpan.</p>
            ) : null}

            {visibleParticipants.map((participant) => (
              <div key={participant.id || participant.nim || getRegistrantName(participant)} className="flex flex-col gap-3 border-b border-[#EEF0F7] px-5 py-4 last:border-b-0 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F0F3FF] text-[#5368EA]">
                    <UserRound className="h-5 w-5" strokeWidth={2.4} />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-extrabold text-[#202433]">{getRegistrantName(participant)}</p>
                    <p className="mt-1 truncate text-xs font-bold text-[#A5ABBA]">{getRegistrantNim(participant)} - {getRegistrantProgram(participant)}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-3 text-xs font-semibold text-[#8F96A8] lg:justify-end">
                  <span className="inline-flex items-center gap-1.5"><Mail className="h-3.5 w-3.5" />{getRegistrantEmail(participant)}</span>
                  <span className="inline-flex items-center gap-1.5"><Phone className="h-3.5 w-3.5" />{getRegistrantPhone(participant)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function DetailInfo({ label, value }) {
  return (
    <div className="rounded-[8px] bg-[#F7F8FE] p-4">
      <p className="text-[11px] font-extrabold uppercase text-[#A5ABBA]">{label}</p>
      <p className="mt-1 text-sm font-bold text-[#202433]">{value}</p>
    </div>
  )
}

export default RiwayatEOPage
