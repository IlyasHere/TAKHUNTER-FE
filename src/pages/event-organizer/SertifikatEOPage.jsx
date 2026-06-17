import {
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  Link,
  ListFilter,
  LockKeyhole,
  MapPin,
  Search,
  Send,
  ToggleRight,
  UsersRound,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import Toast from '../../components/ui/Toast'
import { checkAuth } from '../../services/authService'
import {
  getEOSertifikatKegiatan,
  getEOSertifikatPeserta,
  terbitkanSertifikatMassal,
} from '../../services/sertifikatService'
import EOLayout from './components/EOLayout'
import guideIllustration from '../../../GAMBAR DIBAWAH PANDUAN SINGKAT.png'

const getStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem('user')) || null
  } catch {
    return null
  }
}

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
  return String(value).slice(0, 5).replace(':', '.')
}

const getEventName = (event) => event?.namaKegiatan || event?.name || event?.title || '-'
const getEventCategory = (event) => event?.kategori || event?.category || 'Umum'
const getEventStatus = (event) => event?.statusPublikasi || event?.status || 'DRAFT'
const getEventStartDate = (event) => event?.tanggalMulai || event?.tanggal || event?.date || event?.startDate
const getEventTime = (event) => event?.waktuMulai || event?.waktu || event?.time
const getEventLocation = (event) => event?.lokasi || event?.location || '-'
const getEventParticipantCount = (event) => Number(event?.jumlahPendaftar ?? event?.totalPeserta ?? event?.peserta ?? event?.registrants ?? 0)
const getRegistrantName = (registrant) => registrant.namaMahasiswa || registrant.name || registrant.nama || '-'
const getRegistrantNim = (registrant) => registrant.nim || registrant.nomorInduk || '-'
const getRegistrantKey = (registrant) => registrant.pendaftaranId || registrant.id
const getRegistrantStatus = (registrant) => String(registrant.statusPendaftaran || registrant.status || 'PENDING').toUpperCase()
const isRegistrantApproved = (registrant) => getRegistrantStatus(registrant) === 'DITERIMA'
const getIssuedCount = (event) => Number(event.jumlahSertifikatTerbit ?? event.sertifikatTerbit ?? 0)

const getRegistrationBadge = (status) => {
  if (status === 'DITERIMA') return { label: 'Diterima', className: 'bg-[#EAF7F0] text-[#168148]' }
  if (status === 'DITOLAK') return { label: 'Ditolak', className: 'bg-[#FFECEC] text-[#B42318]' }
  if (status === 'MENUNGGU') return { label: 'Menunggu ACC', className: 'bg-[#FFF4D6] text-[#916400]' }

  return { label: 'Menunggu ACC', className: 'bg-[#FFF4D6] text-[#916400]' }
}

const getStatusMeta = (status) => {
  if (status === 'AKTIF') return { label: 'Aktif', className: 'bg-[#E5E8FF] text-[#5368EA]', dotClassName: 'bg-[#5368EA]' }
  if (status === 'SELESAI') return { label: 'Selesai', className: 'bg-[#E0E3E6] text-[#555B68]', dotClassName: 'bg-[#7B8190]' }
  return { label: 'Draft', className: 'bg-[#F0F2FF] text-[#5368EA]', dotClassName: 'bg-[#7A8BFF]' }
}

const dummyCertificateEvents = [
  {
    id: 'cert-intelecta',
    namaKegiatan: 'Intelecta Cup',
    kategori: 'LOMBA',
    statusPublikasi: 'AKTIF',
    tanggalMulai: '2026-06-21',
    waktuMulai: '09:00',
    lokasi: 'Auditorium Telkom University',
    jumlahPendaftar: 42,
    jumlahSertifikatTerbit: 18,
  },
  {
    id: 'cert-seminar-karier',
    namaKegiatan: 'Seminar Karier',
    kategori: 'SEMINAR',
    statusPublikasi: 'AKTIF',
    tanggalMulai: '2026-06-24',
    waktuMulai: '13:00',
    lokasi: 'Gedung Damar',
    jumlahPendaftar: 78,
    jumlahSertifikatTerbit: 52,
  },
  {
    id: 'cert-bootcamp-web',
    namaKegiatan: 'Bootcamp Web',
    kategori: 'BOOTCAMP',
    statusPublikasi: 'DRAFT',
    tanggalMulai: '2026-06-28',
    waktuMulai: '10:00',
    lokasi: 'Lab Programming FIT',
    jumlahPendaftar: 35,
    jumlahSertifikatTerbit: 0,
  },
  {
    id: 'cert-kepanitiaan-expo',
    namaKegiatan: 'Kepanitiaan Expo',
    kategori: 'KEPANITIAAN',
    statusPublikasi: 'AKTIF',
    tanggalMulai: '2026-07-02',
    waktuMulai: '08:30',
    lokasi: 'Student Center',
    jumlahPendaftar: 26,
    jumlahSertifikatTerbit: 11,
  },
]

function CertificateListView({ events, isLoading, errorMessage, onSelectEvent }) {
  return (
    <>
      <section className="mb-5 flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-[21px] font-bold leading-tight text-[#202433]">Sertifikat</h2>
          <p className="mt-1 text-[13px] font-semibold text-[#9BA2B5]">
            Pilih kegiatan untuk mengelola penerbitan sertifikat peserta.
          </p>
        </div>
        <p className="rounded-lg bg-[#F0F2FF] px-4 py-3 text-xs font-black text-[#5368EA]">{events.length} kegiatan</p>
      </section>

      {errorMessage ? (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">
          {errorMessage}
        </div>
      ) : null}

      <section className="overflow-hidden rounded-[12px] bg-white shadow-[0_14px_30px_rgba(41,49,91,0.07)]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] border-collapse text-left">
            <thead>
              <tr className="h-16 text-left text-[13px] font-black text-[#B0B5C5]">
                <th className="px-8">Nama Kegiatan</th>
                <th className="px-5">Waktu & Lokasi</th>
                <th className="px-5">Participant</th>
                <th className="px-5">Status</th>
                <th className="px-5">Sertifikat</th>
                <th className="px-8 text-right">
                  <ListFilter className="ml-auto h-5 w-5 text-[#5368EA]" strokeWidth={2.4} />
                </th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-8 py-12 text-center text-sm font-bold text-[#A0A6B7]">Memuat kegiatan...</td>
                </tr>
              ) : null}

              {!isLoading && errorMessage ? (
                <tr>
                  <td colSpan={6} className="px-8 py-12 text-center text-sm font-bold text-red-600">{errorMessage}</td>
                </tr>
              ) : null}

              {!isLoading && !errorMessage && events.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-8 py-12 text-center text-sm font-bold text-[#A0A6B7]">Belum ada kegiatan yang tersedia.</td>
                </tr>
              ) : null}

              {!isLoading && !errorMessage ? events.map((event) => {
                const statusMeta = getStatusMeta(getEventStatus(event))
                const participants = getEventParticipantCount(event)
                const issued = getIssuedCount(event)

                return (
                  <tr key={event.id} className="group border-t border-[#EEF0F7] bg-white text-[#202433] transition hover:bg-[#F8F9FF]">
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-4">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F0F2FF] text-[#5368EA]">
                          <CalendarDays className="h-5 w-5" strokeWidth={2.4} />
                        </div>
                        <div>
                          <p className="max-w-[210px] truncate text-[15px] font-black leading-tight text-[#202433]">{getEventName(event)}</p>
                          <p className="mt-1 text-xs font-extrabold text-[#5368EA]">Kategori: {String(getEventCategory(event)).toUpperCase()}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-5 text-sm font-bold text-[#5F6678]">
                      <div className="flex min-w-0 items-center gap-2">
                        <CalendarDays className="h-4 w-4 shrink-0 text-[#5368EA]" strokeWidth={2.4} />
                        <span className="truncate">{formatDate(getEventStartDate(event))}, {formatTime(getEventTime(event))}</span>
                      </div>
                      <div className="mt-1.5 flex min-w-0 items-center gap-2">
                        <MapPin className="h-4 w-4 shrink-0 text-[#5368EA]" strokeWidth={2.4} />
                        <span className="truncate">{getEventLocation(event)}</span>
                      </div>
                    </td>
                    <td className="px-5 py-5">
                      <div className="flex items-center gap-2">
                        <UsersRound className="h-4 w-4 text-[#5368EA]" strokeWidth={2.4} />
                        <span className="text-sm font-black">{participants}</span>
                      </div>
                    </td>
                    <td className="px-5 py-5">
                      <span className={`inline-flex items-center gap-2 rounded-[4px] px-3 py-1.5 text-xs font-black ${statusMeta.className}`}>
                        <span className={`h-2 w-2 rounded-full ${statusMeta.dotClassName}`} />
                        {statusMeta.label}
                      </span>
                    </td>
                    <td className="px-5 py-5">
                      <p className="text-sm font-black leading-none text-[#202433]">{issued}</p>
                      <p className="mt-1 text-xs font-black text-[#5368EA]">sertifikat</p>
                    </td>
                    <td className="px-8 py-5">
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => onSelectEvent(event)}
                          className="inline-flex h-10 min-w-[132px] items-center justify-center rounded-lg bg-[#5368EA] px-4 text-xs font-black text-white shadow-[0_12px_24px_rgba(83,104,234,0.18)] transition hover:bg-[#4258D8]"
                        >
                          Kelola Sertifikat
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              }) : null}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}

function CertificateIssueView({
  event,
  registrants,
  searchQuery,
  setSearchQuery,
  folderUrl,
  setFolderUrl,
  eligibility,
  setEligibility,
  publishResult,
  isPublishing,
  errorMessage,
  onBack,
  onPublish,
}) {
  const filteredRegistrants = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    if (!query) return registrants

    return registrants.filter((registrant) =>
      [getRegistrantName(registrant), getRegistrantNim(registrant), registrant.email]
        .some((field) => String(field || '').toLowerCase().includes(query)),
    )
  }, [registrants, searchQuery])

  const eligibleCount = registrants.filter((registrant) => {
    const key = getRegistrantKey(registrant)
    return eligibility[key] && registrant.mahasiswaId && isRegistrantApproved(registrant) && !registrant.sertifikatTerbit
  }).length

  return (
    <div className="grid h-full min-h-0 gap-0 overflow-hidden xl:grid-cols-[minmax(0,1fr)_338px]">
      <main className="min-h-0 overflow-y-auto bg-[#F4F3FC] px-5 py-6 lg:px-10 lg:py-9">
      <section className="mb-6 flex items-center justify-between gap-4 pt-2">
        <div className="flex min-w-0 items-center gap-3">
          <button type="button" onClick={onBack} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#5368EA] transition hover:bg-[#F0F2FF]" aria-label="Kembali">
            <ChevronLeft className="h-6 w-6" strokeWidth={2.6} />
          </button>
          <div className="min-w-0">
            <h2 className="truncate text-[21px] font-bold leading-tight text-[#202433]">Penerbitan Sertifikat</h2>
            <p className="mt-1 text-[13px] font-semibold text-[#9BA2B5]">Validasi kelayakan peserta dan tautkan folder sertifikat untuk kegiatan terpilih.</p>
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-[12px] bg-white shadow-[0_14px_30px_rgba(41,49,91,0.07)] xl:grid xl:grid-cols-[340px_minmax(0,1fr)]">
        <div className="bg-[#5368EA] p-5 text-white">
          <h3 className="mb-5 border-b border-white/25 pb-4 text-[16px] font-bold">Informasi Kegiatan</h3>
          <div>
            <p className="text-[11px] font-semibold uppercase text-white/70">Nama Kegiatan</p>
            <p className="mt-1 text-[15px] font-bold leading-snug">{getEventName(event)}</p>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase text-white/70">Kategori</p>
              <p className="mt-1 text-[14px] font-bold">{String(getEventCategory(event)).toUpperCase()}</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase text-white/70">Peserta</p>
              <p className="mt-1 text-[14px] font-bold">{event.jumlahPendaftar || registrants.length}</p>
            </div>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase text-white/70">Tanggal</p>
              <p className="mt-1 text-[14px] font-bold">{formatDate(event.tanggal)}</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase text-white/70">Kelayakan</p>
              <p className="mt-1 text-[14px] font-bold">{eligibleCount}</p>
            </div>
          </div>
        </div>

        <div className="px-5 pb-7 pt-10">
          <h3 className="text-[16px] font-bold text-[#171B29]">Tautan Folder Sertifikat</h3>
          <p className="mt-3 max-w-2xl text-[13px] font-semibold leading-relaxed text-[#5E6677]">
            Masukkan tautan Google Drive folder sertifikat agar sertifikat dapat dipetakan berdasarkan NIM mahasiswa pada nama berkas.
            Atur akses Drive ke <span className="font-bold text-[#5368EA]">Anyone with the link</span> minimal sebagai <span className="font-bold text-[#5368EA]">Viewer</span>, agar mahasiswa bisa membuka sertifikat.
          </p>
          <div className="mt-7 flex flex-col gap-3 lg:flex-row">
            <input
              value={folderUrl}
              onChange={(eventChange) => setFolderUrl(eventChange.target.value)}
              placeholder="https://drive.google.com/drive/folders/..."
              className="h-12 min-w-0 flex-1 rounded-[8px] border border-[#D5DBEA] bg-white px-4 text-sm font-semibold text-[#171B29] outline-none transition placeholder:text-[#8A93A5] focus:border-[#5368EA] focus:ring-4 focus:ring-[#E5E8FF]"
            />
            <button
              type="button"
              onClick={onPublish}
              disabled={isPublishing}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-[8px] bg-[#5368EA] px-5 text-[13px] font-semibold text-white shadow-[0_12px_24px_rgba(83,104,234,0.20)] transition hover:-translate-y-0.5 hover:bg-[#4258D8] disabled:cursor-not-allowed disabled:opacity-70"
            >
              <Send className="h-4 w-4" strokeWidth={2.3} />
              {isPublishing ? 'Menerbitkan...' : 'Terbitkan Sertifikat'}
            </button>
          </div>
          {publishResult ? (
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[#BFE8CF] bg-[#F0FFF5] px-4 py-3">
                <p className="text-xs font-extrabold uppercase text-[#168148]">Terbit</p>
                <p className="mt-1 text-2xl font-black text-[#168148]">{publishResult.jumlahTerbit ?? 0}</p>
              </div>
              <div className="rounded-xl border border-[#D8E0F2] bg-[#F8FAFF] px-4 py-3">
                <p className="text-xs font-extrabold uppercase text-[#6B7280]">Dilewati</p>
                <p className="mt-1 text-2xl font-black text-[#4B5563]">{publishResult.jumlahDilewati ?? 0}</p>
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {errorMessage ? (
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-600">
          {errorMessage}
        </div>
      ) : null}

      <section className="mt-7">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-[21px] font-bold leading-tight text-[#202433]">Daftar Peserta & Kelayakan</h3>
          </div>
          <div className="flex h-10 w-full items-center rounded-lg bg-white px-4 shadow-[0_10px_22px_rgba(41,49,91,0.06)] sm:w-[320px]">
            <Search className="h-4 w-4 text-[#5368EA]" strokeWidth={2.4} />
            <input
              value={searchQuery}
              onChange={(eventChange) => setSearchQuery(eventChange.target.value)}
              placeholder="Cari nama atau NIM..."
              className="h-full min-w-0 flex-1 bg-transparent px-3 text-[11px] font-medium text-[#202433] outline-none placeholder:text-[#A7ADBC]"
            />
          </div>
        </div>

        <div className="overflow-hidden rounded-[12px] bg-white shadow-[0_14px_30px_rgba(41,49,91,0.07)]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse">
              <thead>
                <tr className="h-16 text-left text-[13px] font-black text-[#B0B5C5]">
                  <th className="px-8">Nama & NIM</th>
                  <th className="px-5">Kelayakan Sertifikat</th>
                  <th className="px-8">Keterangan</th>
                </tr>
              </thead>
              <tbody>
              {filteredRegistrants.length === 0 ? (
                <tr>
                  <td colSpan={3} className="border-t border-[#EEF0F7] px-8 py-12 text-center text-sm font-bold text-[#A0A6B7]">Belum ada peserta yang cocok.</td>
                </tr>
              ) : null}
              {filteredRegistrants.map((registrant) => {
                const registrantKey = getRegistrantKey(registrant)
                const isEligible = Boolean(eligibility[registrantKey])
                const isPublished = Boolean(registrant.sertifikatTerbit)
                const hasLinkedStudent = Boolean(registrant.mahasiswaId)
                const registrationStatus = getRegistrantStatus(registrant)
                const registrationBadge = getRegistrationBadge(registrationStatus)
                const isApproved = isRegistrantApproved(registrant)
                const isDisabled = isPublished || !hasLinkedStudent || !isApproved

                return (
                  <tr key={registrantKey} className={`border-t border-[#EEF0F7] bg-white text-[#202433] transition hover:bg-[#F8F9FF] ${isDisabled && !isPublished ? 'bg-[#FFFCF5]' : ''}`}>
                    <td className="px-8 py-5">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="max-w-[240px] truncate text-[15px] font-black leading-tight text-[#202433]">{getRegistrantName(registrant)}</p>
                        {!isApproved && !isPublished ? (
                          <span className={`rounded-full px-2.5 py-1 text-[11px] font-black ${registrationBadge.className}`}>
                            {registrationBadge.label}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 text-xs font-black text-[#5368EA]">{getRegistrantNim(registrant)}</p>
                      {!hasLinkedStudent ? (
                        <p className="mt-2 text-xs font-bold text-[#C2410C]">Akun mahasiswa tidak ditemukan</p>
                      ) : null}
                    </td>
                    <td className="px-5 py-5">
                      {isDisabled ? (
                        <div className="inline-flex items-center gap-2 rounded-lg bg-[#E0E3E6] px-3 py-1.5 text-xs font-black text-[#555B68]">
                          <LockKeyhole className="h-4 w-4" strokeWidth={2.5} />
                          Terkunci
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => setEligibility((current) => ({ ...current, [registrantKey]: !isEligible }))}
                            className={`inline-flex h-8 w-14 items-center rounded-full p-1 transition ${
                              isEligible ? 'bg-[#5368EA]' : 'bg-[#DDE2EA]'
                            }`}
                            aria-label="Ubah kelayakan sertifikat"
                          >
                            <span className={`h-6 w-6 rounded-full bg-white shadow transition ${isEligible ? 'translate-x-6' : 'translate-x-0'}`} />
                          </button>
                          <span className="ml-3 text-sm font-bold text-[#5F6678]">Berhak Menerima</span>
                        </>
                      )}
                    </td>
                    <td className="px-8 py-5 text-sm font-bold text-[#5F6678]">
                      {isPublished ? (
                        <span className="inline-flex rounded-full bg-[#EAF7F0] px-3 py-1 text-xs font-black text-[#168148]">Sudah Terbit</span>
                      ) : !hasLinkedStudent ? (
                        <div>
                          <span className="inline-flex rounded-full bg-[#FFF4D6] px-3 py-1 text-xs font-black text-[#916400]">Akun belum terhubung</span>
                          <p className="mt-2 text-xs font-semibold text-[#8A6D1D]">Pastikan pendaftaran terhubung ke akun mahasiswa.</p>
                        </div>
                      ) : !isApproved ? (
                        <div>
                          <span className={`inline-flex rounded-full px-3 py-1 text-xs font-black ${registrationBadge.className}`}>
                            {registrationBadge.label}
                          </span>
                          <p className="mt-2 text-xs font-semibold text-[#8A6D1D]">Approve pendaftaran mahasiswa dulu di menu Kelola Pendaftaran.</p>
                        </div>
                      ) : (
                        <span className="italic">{isEligible && hasLinkedStudent && isApproved ? 'Siap diterbitkan' : 'Tidak dipilih untuk penerbitan'}</span>
                      )}
                    </td>
                  </tr>
                )
              })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="mt-7 border-t border-[#D8E0F2] pt-6">
        <p className="inline-flex items-center gap-3 text-sm font-bold text-[#5E6677]">
          <CheckCircle2 className="h-5 w-5 text-[#5368EA]" strokeWidth={2.4} />
          {eligibleCount} dari {registrants.length} peserta terpilih untuk menerima sertifikat.
        </p>
      </section>
      </main>

      <aside className="relative flex min-h-0 flex-col overflow-y-auto bg-white px-6 py-9 shadow-[-16px_0_42px_rgba(31,37,64,0.05)]">
        <p className="text-[21px] font-bold leading-tight text-[#202433]">Panduan penerbitan</p>
        <p className="mt-2 text-[13px] font-semibold leading-relaxed text-[#9BA2B5]">
          Ikuti tahapan berikut sebelum menerbitkan.
        </p>
        <div className="mt-6">
          <GuideStep icon={CheckCircle2} step="1" title="ACC peserta" description="Pastikan status pendaftaran peserta sudah Diterima di menu Kelola Pendaftaran sebelum dipilih untuk sertifikat." />
          <div className="ml-5 h-5 border-l-2 border-dashed border-[#C7CFFF]" />
          <GuideStep icon={ToggleRight} step="2" title="Pilih kelayakan" description="Aktifkan toggle Berhak Menerima hanya untuk peserta yang memenuhi syarat kehadiran dan ketentuan kegiatan." />
          <div className="ml-5 h-5 border-l-2 border-dashed border-[#C7CFFF]" />
          <GuideStep icon={Link} step="3" title="Kirim tautan" description="Masukkan folder Drive berisi sertifikat, pastikan aksesnya Viewer, lalu terbitkan agar peserta dapat membuka sertifikat." />
        </div>
        <div className="pointer-events-none mt-auto flex justify-end pt-8">
          <img
            src={guideIllustration}
            alt=""
            className="-mb-14 -mr-1 w-[300px] max-w-[94%] select-none object-contain"
            aria-hidden="true"
          />
        </div>
      </aside>
    </div>
  )
}

function GuideStep({ icon: Icon, step, title, description }) {
  return (
    <div className="group flex gap-3 rounded-[10px] border border-[#DDE2FF] bg-white px-3 py-3 transition duration-300 hover:border-[#C7CFFF] hover:shadow-[0_10px_22px_rgba(83,104,234,0.10)]">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] bg-[#F0F2FF] text-[#5368EA] transition duration-300 group-hover:bg-[#E5E8FF]">
        <Icon className="h-5 w-5" strokeWidth={2.4} />
      </div>
      <div className="min-w-0">
        <p className="text-[11px] font-bold uppercase text-[#5368EA]">Langkah {step}</p>
        <p className="mt-0.5 text-[14px] font-bold text-[#171B29] transition group-hover:text-[#5368EA]">{title}</p>
        <p className="mt-1 text-[12px] font-semibold leading-relaxed text-[#687085]">{description}</p>
      </div>
    </div>
  )
}

function SertifikatEOPage() {
  const navigate = useNavigate()
  const [organizerName, setOrganizerName] = useState(getStoredUser()?.name || 'Event Organizer')
  const [events, setEvents] = useState([])
  const [selectedEventId, setSelectedEventId] = useState(null)
  const [registrants, setRegistrants] = useState([])
  const [eligibility, setEligibility] = useState({})
  const [folderUrl, setFolderUrl] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingRegistrants, setIsLoadingRegistrants] = useState(false)
  const [isPublishing, setIsPublishing] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [toastMessage, setToastMessage] = useState('')
  const [publishResult, setPublishResult] = useState(null)

  const handleRequestError = useCallback((error, fallbackMessage) => {
    if (error.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      navigate('/login', { replace: true })
      return
    }

    setErrorMessage(error.message || fallbackMessage)
  }, [navigate])

  const loadEvents = useCallback(async () => {
    try {
      setIsLoading(true)
      setErrorMessage('')
      const data = await getEOSertifikatKegiatan()
      setEvents(data.length > 0 ? data : dummyCertificateEvents)
    } catch (error) {
      if (error.status === 401) {
        handleRequestError(error, 'Gagal memuat data sertifikat.')
        return
      }

      setEvents(dummyCertificateEvents)
      setErrorMessage('')
    } finally {
      setIsLoading(false)
    }
  }, [handleRequestError])

  const loadRegistrants = useCallback(async (kegiatanId) => {
    try {
      setIsLoadingRegistrants(true)
      setSearchQuery('')
      setErrorMessage('')
      const data = await getEOSertifikatPeserta(kegiatanId)
      setRegistrants(data)
      setEligibility(
        data.reduce((result, registrant) => {
          const key = getRegistrantKey(registrant)
          if (!key) return result

          return {
            ...result,
            [key]: Boolean((registrant.layakSertifikat && isRegistrantApproved(registrant)) || registrant.sertifikatTerbit),
          }
        }, {}),
      )
    } catch (error) {
      setRegistrants([])
      setEligibility({})
      handleRequestError(error, 'Gagal memuat daftar peserta.')
    } finally {
      setIsLoadingRegistrants(false)
    }
  }, [handleRequestError])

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
        return loadEvents()
      })
      .catch((error) => {
        handleRequestError(error, 'Gagal memuat data sertifikat.')
      })
  }, [handleRequestError, loadEvents, navigate])

  useEffect(() => {
    if (!selectedEventId) return
    loadRegistrants(selectedEventId)
  }, [loadRegistrants, selectedEventId])

  useEffect(() => {
    if (!toastMessage) return undefined

    const timeoutId = window.setTimeout(() => setToastMessage(''), 3500)
    return () => window.clearTimeout(timeoutId)
  }, [toastMessage])

  const selectedEvent = events.find((event) => event.id === selectedEventId) || null

  const handleSelectEvent = (event) => {
    setSelectedEventId(event.id)
    setFolderUrl('')
    setPublishResult(null)
  }

  const handleBackToList = () => {
    setSelectedEventId(null)
    setRegistrants([])
    setEligibility({})
    setFolderUrl('')
    setSearchQuery('')
    setPublishResult(null)
    setErrorMessage('')
  }

  const handlePublish = async () => {
    try {
      setIsPublishing(true)
      setErrorMessage('')
      setPublishResult(null)

      const payload = {
        driveLink: folderUrl.trim(),
        peserta: registrants
          .filter((registrant) => {
            const key = getRegistrantKey(registrant)

            return (
              Boolean(eligibility[key]) &&
              Boolean(registrant.mahasiswaId) &&
              isRegistrantApproved(registrant) &&
              !registrant.sertifikatTerbit
            )
          })
          .map((registrant) => ({
            pendaftaranId: registrant.pendaftaranId,
            mahasiswaId: registrant.mahasiswaId,
            layak: true,
          })),
      }

      const result = await terbitkanSertifikatMassal(selectedEventId, payload)
      setPublishResult(result)
      setToastMessage(result?.message || 'Sertifikat berhasil diterbitkan.')
      await Promise.all([loadEvents(), loadRegistrants(selectedEventId)])
    } catch (error) {
      handleRequestError(error, 'Gagal menerbitkan sertifikat.')
    } finally {
      setIsPublishing(false)
    }
  }

  return (
    <EOLayout title="Sertifikat" organizerName={organizerName} lockViewport={Boolean(selectedEvent)}>
      <Toast message={toastMessage} onClose={() => setToastMessage('')} />

      {selectedEvent ? (
        isLoadingRegistrants ? (
          <div className="h-full bg-[#F4F3FC] px-5 py-6 lg:px-10 lg:py-9">
            <div className="rounded-[8px] bg-white p-10 text-center text-sm font-semibold text-[#747B8E] shadow-[0_16px_42px_rgba(31,37,64,0.08)]">
              Memuat peserta kegiatan...
            </div>
          </div>
        ) : (
          <CertificateIssueView
            event={selectedEvent}
            registrants={registrants}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            folderUrl={folderUrl}
            setFolderUrl={setFolderUrl}
            eligibility={eligibility}
            setEligibility={setEligibility}
            publishResult={publishResult}
            isPublishing={isPublishing}
            errorMessage={errorMessage}
            onBack={handleBackToList}
            onPublish={handlePublish}
          />
        )
      ) : (
        <main className="min-h-screen bg-[#F4F3FC] px-5 py-6 lg:px-10 lg:py-9">
          <CertificateListView
            events={events}
            isLoading={isLoading}
            errorMessage={errorMessage}
            onSelectEvent={handleSelectEvent}
          />
        </main>
      )}
    </EOLayout>
  )
}

export default SertifikatEOPage
