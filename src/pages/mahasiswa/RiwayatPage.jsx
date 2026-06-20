import { CalendarDays, CheckCircle2, Eye, FileText, Filter, TimerReset, X, XCircle } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import DashboardLayout from '../../components/layout/DashboardLayout'
import { getPendaftaranSaya } from '../../services/pendaftaranService'

const formatDate = (value) => {
  if (!value) return '-'

  const date = new Date(value)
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

  const date = new Date(`${value}T00:00:00`)
  return Number.isNaN(date.getTime()) ? null : date
}

const getCompletionDate = (item) => (
  item?.tanggalSelesai ||
  item?.tanggalAkhir ||
  item?.endDate ||
  item?.tanggal ||
  item?.date
)

const getRejectionReason = (item) => (
  item?.alasanDitolak ||
  item?.alasanPenolakan ||
  item?.catatanPenolakan ||
  item?.rejectionReason ||
  ''
)

const getCertificateLink = (item) => (
  item?.sertifikatLink ||
  item?.driveLink ||
  item?.certificateUrl ||
  item?.fileUrl ||
  ''
)

const FILTERS = [
  { value: 'ALL', label: 'Semua' },
  { value: 'FINISHED', label: 'Kegiatan Selesai' },
  { value: 'UPCOMING', label: 'Belum Selesai' },
]

const DUMMY_HISTORY_ITEMS = [
  {
    id: 'dummy-riwayat-1',
    namaKegiatan: 'Seminar UI/UX Career Path',
    kategori: 'SEMINAR',
    tanggalSelesai: '2026-06-05',
    waktuSelesai: '12:00',
    poinTak: 30,
    status: 'DITERIMA',
    eventOrganizerName: 'HIMA Academy',
    sertifikatLink: 'https://drive.google.com/drive/folders/demo-uiux-career',
  },
  {
    id: 'dummy-riwayat-2',
    namaKegiatan: 'Data Analytics Competition',
    kategori: 'LOMBA',
    tanggalSelesai: '2026-06-12',
    waktuSelesai: '17:00',
    poinTak: 45,
    status: 'DITOLAK',
    eventOrganizerName: 'Data Club Tel-U',
    alasanDitolak: 'Berkas pendaftaran belum lengkap dan NIM tidak sesuai dengan data mahasiswa.',
  },
  {
    id: 'dummy-riwayat-3',
    namaKegiatan: 'Bootcamp Frontend React',
    kategori: 'BOOTCAMP',
    tanggalSelesai: '2026-06-18',
    waktuSelesai: '16:30',
    poinTak: 40,
    status: 'DITERIMA',
    eventOrganizerName: 'Web Dev Community',
    sertifikatLink: 'https://drive.google.com/drive/folders/demo-react-bootcamp',
  },
  {
    id: 'dummy-riwayat-4',
    namaKegiatan: 'Kepanitiaan Expo Kampus',
    kategori: 'KEPANITIAAN',
    tanggalSelesai: '2026-06-20',
    waktuSelesai: '18:00',
    poinTak: 35,
    status: 'MENUNGGU',
    eventOrganizerName: 'BEM Telkom University',
  },
  {
    id: 'dummy-riwayat-5',
    namaKegiatan: 'Workshop Public Speaking',
    kategori: 'SEMINAR',
    tanggalSelesai: '2026-06-25',
    waktuSelesai: '15:00',
    poinTak: 25,
    status: 'DITERIMA',
    eventOrganizerName: 'Student Development Center',
  },
  {
    id: 'dummy-riwayat-6',
    namaKegiatan: 'Business Plan Challenge',
    kategori: 'LOMBA',
    tanggalSelesai: '2026-07-02',
    waktuSelesai: '14:00',
    poinTak: 50,
    status: 'DITOLAK',
    eventOrganizerName: 'Entrepreneurship Club',
    alasanDitolak: 'Kuota peserta sudah penuh saat proses verifikasi dilakukan.',
  },
  {
    id: 'dummy-riwayat-7',
    namaKegiatan: 'Cyber Security Fundamental',
    kategori: 'BOOTCAMP',
    tanggalSelesai: '2026-07-08',
    waktuSelesai: '16:00',
    poinTak: 42,
    status: 'MENUNGGU',
    eventOrganizerName: 'Cyber Lab',
  },
  {
    id: 'dummy-riwayat-8',
    namaKegiatan: 'Volunteer Digital Festival',
    kategori: 'KEPANITIAAN',
    tanggalSelesai: '2026-07-14',
    waktuSelesai: '20:00',
    poinTak: 38,
    status: 'DITERIMA',
    eventOrganizerName: 'Digital Festival Committee',
    sertifikatLink: 'https://drive.google.com/drive/folders/demo-digital-festival',
  },
]

const getStatusMeta = (status) => {
  const normalizedStatus = String(status || 'PENDING').toUpperCase()

  if (normalizedStatus === 'DITERIMA') {
    return {
      label: 'Diterima',
      icon: CheckCircle2,
      className: 'bg-[#EAF7F0] text-[#168148]',
    }
  }

  if (normalizedStatus === 'DITOLAK') {
    return {
      label: 'Ditolak',
      icon: XCircle,
      className: 'bg-[#FFECEC] text-[#C91616]',
    }
  }

  return {
    label: 'Menunggu',
    icon: TimerReset,
    className: 'bg-[#FFF6D8] text-[#B98500]',
  }
}

function DetailModal({ item, onClose }) {
  if (!item) return null

  const statusMeta = getStatusMeta(item.status)
  const StatusIcon = statusMeta.icon
  const completionDate = getCompletionDate(item)
  const rejectionReason = getRejectionReason(item)
  const isRejected = String(item.status || '').toUpperCase() === 'DITOLAK'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#171B29]/40 px-4 py-8">
      <div className="w-full max-w-2xl overflow-hidden rounded-[10px] bg-white shadow-[0_24px_64px_rgba(23,27,41,0.25)]">
        <div className="border-b border-[#EEF0F7] px-6 py-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-[#5368EA]">Detail Pendaftaran</p>
              <h3 className="mt-2 text-xl font-bold text-[#202433]">{item.namaKegiatan || '-'}</h3>
            </div>
            <button type="button" onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-[#F4F3FC] text-[#596174]" aria-label="Tutup detail">
              <X className="h-4 w-4" strokeWidth={2.5} />
            </button>
          </div>
        </div>

        <div className="grid gap-4 p-6 sm:grid-cols-2">
          <div className="rounded-[8px] border border-[#EEF0F7] bg-white p-4">
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#A0A6B7]">Status</p>
            <span className={`mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${statusMeta.className}`}>
              <StatusIcon className="h-4 w-4" strokeWidth={2.2} />
              {statusMeta.label}
            </span>
          </div>
          <Info label="Kategori" value={item.kategori || '-'} />
          <Info label="Tanggal Selesai" value={formatDate(completionDate)} />
          <Info label="Waktu" value={formatTime(item.waktuSelesai || item.waktu)} />
          <Info label="Poin TAK" value={`${item.poinTak ?? 0} Poin`} />
          <Info label="Event Organizer" value={item.eventOrganizerName || '-'} />

          {isRejected ? (
            <div className="rounded-[8px] border border-[#FFD6D6] bg-[#FFF7F7] p-4 sm:col-span-2">
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#C91616]">Alasan Ditolak</p>
              <p className="mt-2 text-sm font-semibold leading-relaxed text-[#596174]">
                {rejectionReason || 'Belum ada alasan penolakan dari event organizer.'}
              </p>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}

function Info({ label, value }) {
  return (
    <div className="rounded-[8px] border border-[#EEF0F7] bg-white p-4">
      <p className="text-[11px] font-bold uppercase tracking-wide text-[#A0A6B7]">{label}</p>
      <p className="mt-2 text-sm font-bold text-[#202433]">{value}</p>
    </div>
  )
}

function RiwayatPage() {
  const navigate = useNavigate()
  const [historyItems, setHistoryItems] = useState([])
  const [selectedItem, setSelectedItem] = useState(null)
  const [activeFilter, setActiveFilter] = useState('ALL')
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    if (!localStorage.getItem('token')) {
      navigate('/login', { replace: true })
      return
    }

    getPendaftaranSaya()
      .then(setHistoryItems)
      .catch((error) => {
        setErrorMessage(error.message || 'Gagal memuat riwayat pendaftaran.')
      })
      .finally(() => {
        setIsLoading(false)
      })
  }, [navigate])

  const visibleHistoryItems = historyItems.length > 0 ? historyItems : DUMMY_HISTORY_ITEMS

  const filteredItems = useMemo(() => {
    if (activeFilter === 'ALL') return visibleHistoryItems

    const today = new Date()
    today.setHours(0, 0, 0, 0)

    return visibleHistoryItems.filter((item) => {
      const completionDate = getDateValue(getCompletionDate(item))

      if (!completionDate) return activeFilter === 'UPCOMING'
      if (activeFilter === 'FINISHED') return completionDate < today

      return completionDate >= today
    })
  }, [activeFilter, visibleHistoryItems])

  const handleOpenCertificate = (event, link) => {
    event.stopPropagation()
    if (!link) return
    window.open(link, '_blank', 'noopener,noreferrer')
  }

  return (
    <DashboardLayout hideTopbar mainClassName="min-h-screen bg-[#F4F3FC] px-5 py-6 lg:px-10 lg:py-9">
      <DetailModal item={selectedItem} onClose={() => setSelectedItem(null)} />

      <div className="space-y-7">
        {errorMessage ? (
          <p className="rounded-[10px] border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{errorMessage}</p>
        ) : null}

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[22px] font-bold text-[#202433]">Riwayat Kegiatan</h2>
            <p className="mt-1 text-xs font-semibold text-[#A0A6B7]">{filteredItems.length} kegiatan tersimpan</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsFilterOpen((value) => !value)}
                className="inline-flex h-11 min-w-[126px] items-center justify-center gap-2.5 rounded-[10px] bg-white px-5 text-sm font-bold text-[#5368EA] shadow-[0_14px_32px_rgba(31,37,64,0.06)] transition hover:bg-[#FAFBFF]"
              >
                <Filter className="h-4 w-4" strokeWidth={2.8} />
                Filter
              </button>

              {isFilterOpen ? (
                <div className="absolute right-0 top-[52px] z-20 w-56 rounded-[10px] border border-[#EEF0F7] bg-white p-2 shadow-[0_18px_42px_rgba(31,37,64,0.16)]">
                  {FILTERS.map((filter) => (
                    <button
                      key={filter.value}
                      type="button"
                      onClick={() => {
                        setActiveFilter(filter.value)
                        setIsFilterOpen(false)
                      }}
                      className={`flex h-10 w-full items-center justify-between rounded-[8px] px-3 text-left text-xs font-bold transition ${
                        activeFilter === filter.value
                          ? 'bg-[#F0F3FF] text-[#5368EA]'
                          : 'text-[#596174] hover:bg-[#F7F8FE] hover:text-[#5368EA]'
                      }`}
                    >
                      {filter.label}
                      {activeFilter === filter.value ? <CheckCircle2 className="h-4 w-4" strokeWidth={2.4} /> : null}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        </div>

        <section className="overflow-hidden rounded-[14px] bg-white shadow-[0_14px_32px_rgba(31,37,64,0.06)]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] border-collapse">
              <thead>
                <tr className="border-b border-[#EEF0F7] text-left text-xs font-bold uppercase tracking-wide text-[#A0A6B7]">
                  <th className="px-6 py-4">Nama Kegiatan</th>
                  <th className="px-6 py-4">Kategori</th>
                  <th className="px-6 py-4">Tanggal Selesai</th>
                  <th className="px-6 py-4">Poin TAK</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Sertif</th>
                  <th className="px-6 py-4 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF0F7]">
                {isLoading ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-sm font-semibold text-[#A0A6B7]">Memuat riwayat pendaftaran...</td>
                  </tr>
                ) : null}

                {!isLoading && visibleHistoryItems.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-sm font-semibold text-[#A0A6B7]">Belum ada riwayat pendaftaran.</td>
                  </tr>
                ) : null}

                {!isLoading && visibleHistoryItems.length > 0 && filteredItems.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-sm font-semibold text-[#A0A6B7]">Tidak ada riwayat untuk filter ini.</td>
                  </tr>
                ) : null}

                {!isLoading && filteredItems.map((item) => {
                  const statusMeta = getStatusMeta(item.status)
                  const StatusIcon = statusMeta.icon
                  const completionDate = getCompletionDate(item)
                  const certificateLink = getCertificateLink(item)

                  return (
                    <tr
                      key={item.id || item.namaKegiatan}
                      className="cursor-pointer text-sm font-semibold text-[#596174] transition hover:bg-[#FAFBFF]"
                      onClick={() => setSelectedItem(item)}
                    >
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#F0F3FF] text-[#5368EA]">
                            <FileText className="h-5 w-5" strokeWidth={2.3} />
                          </span>
                          <div>
                            <p className="font-bold text-[#202433]">{item.namaKegiatan || '-'}</p>
                            <p className="mt-1 text-xs text-[#A0A6B7]">{item.eventOrganizerName || '-'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-5">{item.kategori || '-'}</td>
                      <td className="px-6 py-5">
                        <span className="flex items-center gap-2">
                          <CalendarDays className="h-4 w-4 text-[#8E95A7]" strokeWidth={2.1} />
                          {formatDate(completionDate)}
                        </span>
                      </td>
                      <td className="px-6 py-5 font-bold text-[#5368EA]">{item.poinTak ?? 0} Poin</td>
                      <td className="px-6 py-5">
                        <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${statusMeta.className}`}>
                          <StatusIcon className="h-4 w-4" strokeWidth={2.2} />
                          {statusMeta.label}
                        </span>
                      </td>
                      <td className="px-6 py-5">
                        {certificateLink ? (
                          <button
                            type="button"
                            onClick={(event) => handleOpenCertificate(event, certificateLink)}
                            className="font-bold text-[#5368EA] underline-offset-4 transition hover:text-[#0D329D] hover:underline"
                          >
                            Link Sertifikat
                          </button>
                        ) : (
                          <span className="text-[#A0A6B7]">-</span>
                        )}
                      </td>
                      <td className="px-6 py-5 text-center">
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation()
                            setSelectedItem(item)
                          }}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] bg-[#F0F3FF] text-[#5368EA] transition hover:bg-[#5368EA] hover:text-white"
                          aria-label="Lihat detail pendaftaran"
                        >
                          <Eye className="h-4 w-4" strokeWidth={2.3} />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </DashboardLayout>
  )
}

export default RiwayatPage
