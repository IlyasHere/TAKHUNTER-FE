import { CalendarDays, ListFilter, MoreVertical, Pencil, Trash2, UsersRound } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { API_BASE_URL } from '../../../lib/api'

const CATEGORY_OPTIONS = [
  { value: 'SEMINAR', label: 'Seminar' },
  { value: 'BOOTCAMP', label: 'Bootcamp' },
  { value: 'WEBINAR', label: 'Webinar' },
  { value: 'LOMBA', label: 'Lomba' },
  { value: 'KEPANITIAAN', label: 'Kepanitiaan' },
]

const dummyProgressEvents = [
  {
    id: 'dummy-progress-intelecta',
    namaKegiatan: 'Intelecta Cup',
    kategori: 'LOMBA',
    tanggalMulai: '2026-06-21',
    jumlahPendaftar: 42,
    poinTak: 15,
    statusKegiatan: 'WAJIB',
    statusPublikasi: 'AKTIF',
  },
  {
    id: 'dummy-progress-seminar',
    namaKegiatan: 'Seminar Karier',
    kategori: 'SEMINAR',
    tanggalMulai: '2026-06-24',
    jumlahPendaftar: 78,
    poinTak: 10,
    statusKegiatan: 'PILIHAN',
    statusPublikasi: 'AKTIF',
  },
  {
    id: 'dummy-progress-bootcamp',
    namaKegiatan: 'Bootcamp Web',
    kategori: 'BOOTCAMP',
    tanggalMulai: '2026-06-28',
    jumlahPendaftar: 35,
    poinTak: 20,
    statusKegiatan: 'PILIHAN',
    statusPublikasi: 'DRAFT',
  },
  {
    id: 'dummy-progress-webinar',
    namaKegiatan: 'Webinar Data Insight',
    kategori: 'WEBINAR',
    tanggalMulai: '2026-07-08',
    jumlahPendaftar: 24,
    poinTak: 5,
    statusKegiatan: 'PILIHAN',
    statusPublikasi: 'AKTIF',
  },
  {
    id: 'dummy-progress-panitia',
    namaKegiatan: 'Kepanitiaan Expo',
    kategori: 'KEPANITIAAN',
    tanggalMulai: '2026-07-12',
    jumlahPendaftar: 16,
    poinTak: 12,
    statusKegiatan: 'WAJIB',
    statusPublikasi: 'AKTIF',
  },
]

const normalizeValue = (value) => String(value || '').trim().toUpperCase()

const formatCategory = (value) => {
  const normalizedCategory = normalizeValue(value)
  const option = CATEGORY_OPTIONS.find((category) => category.value === normalizedCategory)
  return option?.label || value || '-'
}

const buildAssetUrl = (value) => {
  if (!value) return ''
  if (value.startsWith('http://') || value.startsWith('https://') || value.startsWith('data:')) return value

  const baseUrl = API_BASE_URL?.replace(/\/$/, '') || ''
  const path = value.startsWith('/') ? value : `/${value}`

  return `${baseUrl}${path}`
}

const formatDate = (value) => {
  if (!value) return '-'

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value))
}

const getStatusMeta = (event) => {
  const normalizedStatusKegiatan = normalizeValue(event.statusKegiatan || event.statusWajib || event.jenisStatus)

  if (normalizedStatusKegiatan === 'WAJIB' || event.wajib === true || event.isMandatory === true) {
    return {
      label: 'Wajib',
      statusClass: 'bg-[#DCEAFF] text-[#1459D8]',
      dotClass: 'bg-[#1D64F2]',
    }
  }

  if (normalizedStatusKegiatan === 'PILIHAN' || event.wajib === false || event.isMandatory === false) {
    return {
      label: 'Pilihan',
      statusClass: 'bg-[#DFF7E8] text-[#159447]',
      dotClass: 'bg-[#16B354]',
    }
  }

  const normalizedStatus = event.statusPublikasi || event.status || 'DRAFT'

  if (normalizedStatus === 'AKTIF') {
    return {
      label: 'Pilihan',
      statusClass: 'bg-[#DFF7E8] text-[#159447]',
      dotClass: 'bg-[#16B354]',
    }
  }

  if (normalizedStatus === 'SELESAI') {
    return {
      label: 'Pilihan',
      statusClass: 'bg-[#DCEAFF] text-[#1459D8]',
      dotClass: 'bg-[#1D64F2]',
    }
  }

  return {
    label: 'Pilihan',
    statusClass: 'bg-[#E0E3E6] text-[#555B68]',
    dotClass: 'bg-[#7B8190]',
  }
}

const mapEvent = (event) => {
  const statusMeta = getStatusMeta(event)

  return {
    id: event.id,
    rawCategory: normalizeValue(event.kategori || event.category),
    name: event.namaKegiatan || event.name || '-',
    points: `${event.poinTak ?? event.pointTak ?? 0} TAK Points`,
    category: formatCategory(event.kategori || event.category),
    date: formatDate(event.tanggalMulai || event.tanggal || event.date),
    registrants: event.jumlahPendaftar ?? event.pendaftar ?? event.registrants ?? 0,
    bannerUrl: buildAssetUrl(event.bannerPath || event.bannerUrl || event.banner || event.gambarUrl || event.imageUrl),
    ...statusMeta,
  }
}

function EOEventsTable({ events = [], selectedEventId = '', isLoading = false, errorMessage = '', onDelete }) {
  const navigate = useNavigate()
  const [categoryFilter, setCategoryFilter] = useState('ALL')
  const shouldUseDummyEvents = !isLoading && events.length === 0
  const sourceEvents = shouldUseDummyEvents ? dummyProgressEvents : events
  const selectedEvents = selectedEventId ? sourceEvents.filter((event) => String(event.id) === String(selectedEventId)) : sourceEvents
  const filteredEvents = selectedEvents.filter((event) => categoryFilter === 'ALL' || normalizeValue(event.kategori || event.category) === categoryFilter)
  const mappedEvents = filteredEvents.map(mapEvent)

  return (
    <section>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h3 className="text-[22px] font-bold text-[#202433]">Progress Kegiatan</h3>
        <div className="flex items-center gap-3">
          <label className="relative flex h-10 items-center gap-2 rounded-lg bg-white px-4 text-xs font-black text-[#5368EA] shadow-[0_10px_22px_rgba(41,49,91,0.06)]">
            <ListFilter className="h-4 w-4" strokeWidth={2.4} />
            <select
              className="cursor-pointer appearance-none bg-transparent pr-5 text-xs font-black text-[#5368EA] outline-none"
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              aria-label="Filter kategori"
            >
              <option value="ALL">Filter</option>
              {CATEGORY_OPTIONS.map((category) => (
                <option key={category.value} value={category.value}>{category.label}</option>
              ))}
            </select>
          </label>
          <p className="rounded-lg bg-[#F0F2FF] px-4 py-3 text-xs font-black text-[#5368EA]">{mappedEvents.length} kegiatan</p>
        </div>
      </div>

      {errorMessage && !shouldUseDummyEvents ? (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">
          {errorMessage}
        </div>
      ) : null}

      <div className="overflow-hidden rounded-[12px] bg-white shadow-[0_14px_30px_rgba(41,49,91,0.07)]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] border-collapse">
            <thead>
              <tr className="h-16 text-left text-[13px] font-black text-[#B0B5C5]">
                <th className="px-8">Nama Kegiatan</th>
                <th className="px-5">Kategori</th>
                <th className="px-5">Tanggal</th>
                <th className="px-5">Participant</th>
                <th className="px-5">Status</th>
                <th className="px-8 text-right">
                  <ListFilter className="ml-auto h-5 w-5 text-[#5368EA]" strokeWidth={2.4} />
                </th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan="6" className="px-8 py-12 text-center text-sm font-bold text-[#A0A6B7]">
                  Memuat data kegiatan...
                </td>
              </tr>
            ) : null}

            {!isLoading && mappedEvents.length === 0 ? (
              <tr>
                <td colSpan="6" className="px-8 py-12 text-center text-sm font-bold text-[#A0A6B7]">
                  {selectedEventId || categoryFilter !== 'ALL' ? 'Tidak ada kegiatan yang cocok dengan pilihan ini.' : 'Belum ada kegiatan. Klik Tambah Kegiatan untuk membuat kegiatan pertama.'}
                </td>
              </tr>
            ) : null}

            {!isLoading && mappedEvents.map((event) => (
                <tr key={event.id} className="group border-t border-[#EEF0F7] bg-white text-[#202433] transition hover:bg-[#F8F9FF]">
                  <td className="px-8 py-5">
                    <div className="flex items-center gap-4">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#F2F4FF] text-[#5368EA]">
                        {event.bannerUrl ? (
                          <img className="h-full w-full object-cover" src={event.bannerUrl} alt="" />
                        ) : (
                          <CalendarDays className="h-5 w-5" strokeWidth={2.4} />
                        )}
                      </div>
                      <div>
                        <p className="max-w-[210px] truncate text-[15px] font-bold leading-tight text-[#202433]">{event.name}</p>
                        <p className="mt-1 text-xs font-bold text-[#5368EA]">{event.points}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-5">
                    <span className="text-sm font-bold text-[#596174]">{event.category}</span>
                  </td>
                  <td className="px-5 py-5 text-sm font-bold text-[#5F6678]">{event.date}</td>
                  <td className="px-5 py-5">
                    <div className="flex items-center gap-2">
                      <UsersRound className="h-4 w-4 text-[#5368EA]" strokeWidth={2.4} />
                      <span className="text-sm font-black">{event.registrants}</span>
                    </div>
                  </td>
                  <td className="px-5 py-5">
                    <span className={`inline-flex items-center gap-2 rounded-[4px] px-3 py-1.5 text-xs font-black ${event.statusClass}`}>
                      <span className={`h-2 w-2 rounded-full ${event.dotClass}`} />
                      {event.label}
                    </span>
                  </td>
                  <td className="px-8 py-5">
                    <div className="flex items-center justify-end gap-2">
                      <button className="flex h-9 w-9 items-center justify-center rounded-lg text-[#5368EA] transition hover:bg-[#EEF1FF]" type="button" aria-label="Edit kegiatan" onClick={() => navigate(`/event-organizer/kegiatan/${event.id}/edit`)}>
                        <Pencil className="h-4 w-4" strokeWidth={2.4} />
                      </button>
                      <button className="flex h-9 w-9 items-center justify-center rounded-lg text-[#DC1717] transition hover:bg-[#FFF0F0]" type="button" aria-label="Hapus kegiatan" onClick={() => onDelete?.(event.id)}>
                        <Trash2 className="h-4 w-4" strokeWidth={2.4} />
                      </button>
                      <MoreVertical className="h-5 w-5 text-[#B0B5C5]" strokeWidth={2.4} />
                    </div>
                  </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      </div>
    </section>
  )
}

export default EOEventsTable
