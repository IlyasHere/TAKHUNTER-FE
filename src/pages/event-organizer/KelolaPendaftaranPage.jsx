import { Archive, CalendarDays, Check, CheckCircle2, ChevronLeft, ChevronRight, Clock3, Eye, Search, UserRound, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import Toast from '../../components/ui/Toast'
import { checkAuth } from '../../services/authService'
import { getKegiatanList } from '../../services/kegiatanService'
import { getPendaftarByKegiatan, updateStatusPendaftaran } from '../../services/pendaftaranService'
import EOLayout from './components/EOLayout'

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
  if (Number.isNaN(date.getTime())) return '-'

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

const formatCategory = (value) => {
  const category = String(value || '').replace(/_/g, ' ').toLowerCase()
  if (!category) return '-'

  return category
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

const getStatusMeta = (status) => {
  const normalizedStatus = String(status || 'PENDING').toUpperCase()

  if (normalizedStatus === 'DITERIMA') {
    return {
      label: 'Diterima',
      className: 'text-[#137A3A]',
    }
  }

  if (normalizedStatus === 'DITOLAK') {
    return {
      label: 'Ditolak',
      className: 'text-[#B91212]',
    }
  }

  return {
    label: 'Menunggu',
    className: 'text-[#916400]',
  }
}

const getRegistrantCount = (event) => Number(event?.jumlahPendaftar ?? event?.pendaftar ?? event?.registrants ?? 0)

const getRegistrantName = (registrant) =>
  registrant?.namaMahasiswa || registrant?.nama || registrant?.name || registrant?.mahasiswa?.name || registrant?.mahasiswa?.nama || '-'

const getRegistrantNim = (registrant) => registrant?.nim || registrant?.mahasiswa?.nim || '-'

const getRegistrantProgram = (registrant) =>
  registrant?.programStudi || registrant?.prodi || registrant?.jurusan || registrant?.mahasiswa?.programStudi || '-'

const getRegistrantEmail = (registrant) => registrant?.email || registrant?.mahasiswa?.email || '-'

const getRegistrantPhone = (registrant) =>
  registrant?.nomorWhatsApp || registrant?.noWhatsapp || registrant?.phone || registrant?.mahasiswa?.nomorWhatsApp || '-'

const getRegisteredDate = (registrant) =>
  registrant?.tanggalDaftar || registrant?.tanggalPendaftaran || registrant?.createdAt || registrant?.created_at || registrant?.updatedAt

const getEventQuota = (event) => Number(event?.kuotaPeserta ?? event?.kuota ?? event?.targetKuota ?? event?.quota ?? 100)
const completedEventsKey = 'takhunter:eo-completed-events'
const registrantsPerPage = 10
const eventCardsPerPage = 4

const programColors = ['#4D96FF', '#18D0A2', '#A855F7', '#FF4F67', '#FFB31A', '#2BBBD0', '#5368EA']

const buildProgramDistribution = (items) => {
  const counts = items.reduce((result, registrant) => {
    const program = getRegistrantProgram(registrant)
    result.set(program, (result.get(program) || 0) + 1)
    return result
  }, new Map())

  return Array.from(counts.entries())
    .sort(([, firstCount], [, secondCount]) => secondCount - firstCount)
    .map(([program, count], index) => ({
      program,
      count,
      color: programColors[index % programColors.length],
    }))
}

const buildDonutGradient = (items, total, fallbackColor = '#5368EA') => {
  if (!total || items.length === 0) {
    return `conic-gradient(${fallbackColor} 0deg, ${fallbackColor} 0deg, #EEF0F7 0deg 360deg)`
  }

  let currentDegree = 0
  const segments = items.map((item) => {
    const nextDegree = currentDegree + (item.count / total) * 360
    const segment = `${item.color} ${currentDegree}deg ${nextDegree}deg`
    currentDegree = nextDegree
    return segment
  })

  return `conic-gradient(${segments.join(', ')}, #EEF0F7 ${currentDegree}deg 360deg)`
}

const getEventDateValue = (event, key) => event?.[key] || event?.tanggalSelesai || event?.tanggal || event?.date

const isEventFinishedByDate = (event) => {
  const endDateValue = getEventDateValue(event, 'tanggalSelesai')
  if (!endDateValue) return false

  const endDate = new Date(`${endDateValue}T23:59:59`)
  return !Number.isNaN(endDate.getTime()) && endDate < new Date()
}

const getCompletedEvents = () => {
  try {
    const value = JSON.parse(localStorage.getItem(completedEventsKey) || '[]')
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}

const saveCompletedEvent = (event, registrants) => {
  const currentItems = getCompletedEvents()
  const archivedItem = {
    id: event.id,
    kegiatanId: event.id,
    namaKegiatan: event.namaKegiatan || event.name || '-',
    kategori: event.kategori || '-',
    tanggal: event.tanggal || event.tanggalMulai || event.date,
    tanggalMulai: event.tanggalMulai || event.tanggal || event.date,
    tanggalSelesai: event.tanggalSelesai || event.tanggal || event.date,
    waktu: event.waktu || event.waktuMulai || '',
    lokasi: event.lokasi || '-',
    poinTak: event.poinTak ?? 0,
    kuotaPeserta: getEventQuota(event),
    completedAt: new Date().toISOString(),
    peserta: registrants,
  }

  localStorage.setItem(
    completedEventsKey,
    JSON.stringify([archivedItem, ...currentItems.filter((item) => String(item.id) !== String(event.id))]),
  )
}

const dummyEvents = [
  {
    id: 'dummy-intelecta',
    namaKegiatan: 'Intelecta Cup',
    kategori: 'LOMBA',
    tanggal: '2026-06-16',
    tanggalMulai: '2026-06-15',
    tanggalSelesai: '2026-06-16',
    jumlahPendaftar: 15,
    kuotaPeserta: 100,
    isDummy: true,
  },
  {
    id: 'dummy-seminar-karier',
    namaKegiatan: 'Seminar Karier',
    kategori: 'SEMINAR',
    tanggal: '2026-06-26',
    tanggalMulai: '2026-06-26',
    tanggalSelesai: '2026-06-26',
    jumlahPendaftar: 10,
    kuotaPeserta: 80,
    isDummy: true,
  },
  {
    id: 'dummy-bootcamp-web',
    namaKegiatan: 'Bootcamp Web',
    kategori: 'BOOTCAMP',
    tanggal: '2026-06-28',
    tanggalMulai: '2026-06-28',
    tanggalSelesai: '2026-06-29',
    jumlahPendaftar: 10,
    kuotaPeserta: 60,
    isDummy: true,
  },
  {
    id: 'dummy-kepanitiaan-expo',
    namaKegiatan: 'Kepanitiaan Expo',
    kategori: 'KEPANITIAAN',
    tanggal: '2026-07-02',
    tanggalMulai: '2026-07-02',
    tanggalSelesai: '2026-07-04',
    jumlahPendaftar: 10,
    kuotaPeserta: 50,
    isDummy: true,
  },
  {
    id: 'dummy-webinar-data',
    namaKegiatan: 'Webinar Data Insight',
    kategori: 'WEBINAR',
    tanggal: '2026-07-08',
    tanggalMulai: '2026-07-08',
    tanggalSelesai: '2026-07-08',
    jumlahPendaftar: 3,
    kuotaPeserta: 120,
    isDummy: true,
  },
  {
    id: 'dummy-lomba-poster',
    namaKegiatan: 'Lomba Poster Digital',
    kategori: 'LOMBA',
    tanggal: '2026-07-12',
    tanggalMulai: '2026-07-12',
    tanggalSelesai: '2026-07-13',
    jumlahPendaftar: 2,
    kuotaPeserta: 75,
    isDummy: true,
  },
]

const dummyRegistrantsByEvent = {
  'dummy-intelecta': [
    { id: 'int-1', namaMahasiswa: 'Alya Maharani', nim: '1301223011', programStudi: 'S1 Informatika', email: 'alya@student.telkomuniversity.ac.id', nomorWhatsApp: '081234560011', tanggalDaftar: '2026-06-17', status: 'PENDING', alasan: 'Ingin mengikuti kompetisi dan menambah pengalaman.' },
    { id: 'int-2', namaMahasiswa: 'Bima Pratama', nim: '1301223022', programStudi: 'S1 Sistem Informasi', email: 'bima@student.telkomuniversity.ac.id', nomorWhatsApp: '081234560022', tanggalDaftar: '2026-06-17', status: 'DITERIMA', alasan: 'Tertarik dengan bidang inovasi digital.' },
    { id: 'int-3', namaMahasiswa: 'Nadia Fitri', nim: '1301223033', programStudi: 'S1 Rekayasa Perangkat Lunak', email: 'nadia@student.telkomuniversity.ac.id', nomorWhatsApp: '081234560033', tanggalDaftar: '2026-06-18', status: 'PENDING', alasan: 'Mau ikut lomba bersama tim kampus.' },
    { id: 'int-4', namaMahasiswa: 'Rizky Ananda', nim: '1301223044', programStudi: 'S1 Data Sains', email: 'rizky@student.telkomuniversity.ac.id', nomorWhatsApp: '081234560044', tanggalDaftar: '2026-06-18', status: 'DITOLAK', alasan: 'Mendaftar untuk kategori business case.' },
    { id: 'int-5', namaMahasiswa: 'Dewi Lestari', nim: '1301223055', programStudi: 'S1 Informatika', email: 'dewi@student.telkomuniversity.ac.id', nomorWhatsApp: '081234560055', tanggalDaftar: '2026-06-19', status: 'PENDING', alasan: 'Ingin mengasah skill presentasi.' },
    { id: 'int-6', namaMahasiswa: 'Farhan Maulana', nim: '1301223066', programStudi: 'S1 Sistem Informasi', email: 'farhan@student.telkomuniversity.ac.id', nomorWhatsApp: '081234560066', tanggalDaftar: '2026-06-19', status: 'DITERIMA', alasan: 'Tertarik ikut cabang UI/UX challenge.' },
    { id: 'int-7', namaMahasiswa: 'Salsa Putri', nim: '1301223077', programStudi: 'S1 Desain Komunikasi Visual', email: 'salsa@student.telkomuniversity.ac.id', nomorWhatsApp: '081234560077', tanggalDaftar: '2026-06-20', status: 'PENDING', alasan: 'Mau ikut kategori poster digital.' },
    { id: 'int-8', namaMahasiswa: 'Kevin Ardiansyah', nim: '1301223088', programStudi: 'S1 Informatika', email: 'kevin@student.telkomuniversity.ac.id', nomorWhatsApp: '081234560088', tanggalDaftar: '2026-06-20', status: 'DITERIMA', alasan: 'Mengikuti lomba untuk portofolio.' },
    { id: 'int-9', namaMahasiswa: 'Maya Salsabila', nim: '1301223099', programStudi: 'S1 Manajemen Bisnis Telekomunikasi', email: 'maya@student.telkomuniversity.ac.id', nomorWhatsApp: '081234560099', tanggalDaftar: '2026-06-21', status: 'PENDING', alasan: 'Ingin belajar kompetisi bisnis.' },
    { id: 'int-10', namaMahasiswa: 'Iqbal Ramadhan', nim: '1301223100', programStudi: 'S1 Teknik Industri', email: 'iqbal@student.telkomuniversity.ac.id', nomorWhatsApp: '081234560100', tanggalDaftar: '2026-06-21', status: 'PENDING', alasan: 'Tertarik pada lomba inovasi produk.' },
    { id: 'int-11', namaMahasiswa: 'Cahya Wibowo', nim: '1301223111', programStudi: 'S1 Informatika', email: 'cahya@student.telkomuniversity.ac.id', nomorWhatsApp: '081234560111', tanggalDaftar: '2026-06-22', status: 'PENDING', alasan: 'Ingin mengikuti kategori ide bisnis digital.' },
    { id: 'int-12', namaMahasiswa: 'Laras Sekar', nim: '1301223122', programStudi: 'S1 Sistem Informasi', email: 'laras@student.telkomuniversity.ac.id', nomorWhatsApp: '081234560122', tanggalDaftar: '2026-06-22', status: 'DITERIMA', alasan: 'Mau menambah pengalaman kompetisi.' },
    { id: 'int-13', namaMahasiswa: 'Tegar Pamungkas', nim: '1301223133', programStudi: 'S1 Rekayasa Perangkat Lunak', email: 'tegar@student.telkomuniversity.ac.id', nomorWhatsApp: '081234560133', tanggalDaftar: '2026-06-23', status: 'PENDING', alasan: 'Tertarik mengikuti final pitch.' },
    { id: 'int-14', namaMahasiswa: 'Nisa Oktaviani', nim: '1301223144', programStudi: 'S1 Data Sains', email: 'nisa@student.telkomuniversity.ac.id', nomorWhatsApp: '081234560144', tanggalDaftar: '2026-06-23', status: 'DITOLAK', alasan: 'Ingin mengikuti lomba analisis data.' },
    { id: 'int-15', namaMahasiswa: 'Hafiz Maulana', nim: '1301223155', programStudi: 'S1 Teknik Industri', email: 'hafiz@student.telkomuniversity.ac.id', nomorWhatsApp: '081234560155', tanggalDaftar: '2026-06-24', status: 'PENDING', alasan: 'Mau mengembangkan proposal inovasi.' },
  ],
  'dummy-seminar-karier': [
    { id: 'sem-1', namaMahasiswa: 'Rara Anggraini', nim: '1201224011', programStudi: 'S1 Akuntansi', email: 'rara@student.telkomuniversity.ac.id', nomorWhatsApp: '082233440011', tanggalDaftar: '2026-06-17', status: 'PENDING', alasan: 'Ingin memahami persiapan karier.' },
    { id: 'sem-2', namaMahasiswa: 'Fahmi Hidayat', nim: '1201224022', programStudi: 'S1 Manajemen', email: 'fahmi@student.telkomuniversity.ac.id', nomorWhatsApp: '082233440022', tanggalDaftar: '2026-06-18', status: 'DITERIMA', alasan: 'Butuh insight magang dan CV.' },
    { id: 'sem-3', namaMahasiswa: 'Lina Permata', nim: '1201224033', programStudi: 'S1 Administrasi Bisnis', email: 'lina@student.telkomuniversity.ac.id', nomorWhatsApp: '082233440033', tanggalDaftar: '2026-06-18', status: 'PENDING', alasan: 'Ingin belajar personal branding.' },
    { id: 'sem-4', namaMahasiswa: 'Bagas Saputra', nim: '1201224044', programStudi: 'S1 Ilmu Komunikasi', email: 'bagas@student.telkomuniversity.ac.id', nomorWhatsApp: '082233440044', tanggalDaftar: '2026-06-19', status: 'DITERIMA', alasan: 'Tertarik sesi interview practice.' },
    { id: 'sem-5', namaMahasiswa: 'Citra Nuraini', nim: '1201224055', programStudi: 'S1 Digital Public Relations', email: 'citra@student.telkomuniversity.ac.id', nomorWhatsApp: '082233440055', tanggalDaftar: '2026-06-19', status: 'DITOLAK', alasan: 'Mendaftar untuk sesi career talk.' },
    { id: 'sem-6', namaMahasiswa: 'Aditya Nugraha', nim: '1201224066', programStudi: 'S1 Manajemen', email: 'aditya@student.telkomuniversity.ac.id', nomorWhatsApp: '082233440066', tanggalDaftar: '2026-06-20', status: 'PENDING', alasan: 'Ingin tahu peluang kerja fresh graduate.' },
    { id: 'sem-7', namaMahasiswa: 'Putri Amelia', nim: '1201224077', programStudi: 'S1 Akuntansi', email: 'putri@student.telkomuniversity.ac.id', nomorWhatsApp: '082233440077', tanggalDaftar: '2026-06-20', status: 'PENDING', alasan: 'Mau memperbaiki CV.' },
    { id: 'sem-8', namaMahasiswa: 'Dimas Firmansyah', nim: '1201224088', programStudi: 'S1 Ilmu Komunikasi', email: 'dimas@student.telkomuniversity.ac.id', nomorWhatsApp: '082233440088', tanggalDaftar: '2026-06-21', status: 'DITERIMA', alasan: 'Ingin networking dengan pembicara.' },
    { id: 'sem-9', namaMahasiswa: 'Hana Zahra', nim: '1201224099', programStudi: 'S1 Administrasi Bisnis', email: 'hana@student.telkomuniversity.ac.id', nomorWhatsApp: '082233440099', tanggalDaftar: '2026-06-21', status: 'PENDING', alasan: 'Mau belajar career planning.' },
    { id: 'sem-10', namaMahasiswa: 'Yoga Prasetyo', nim: '1201224100', programStudi: 'S1 Manajemen', email: 'yoga@student.telkomuniversity.ac.id', nomorWhatsApp: '082233440100', tanggalDaftar: '2026-06-22', status: 'PENDING', alasan: 'Mencari referensi industri.' },
  ],
  'dummy-bootcamp-web': [
    { id: 'boot-1', namaMahasiswa: 'Naufal Akbar', nim: '1401225011', programStudi: 'S1 Informatika', email: 'naufal@student.telkomuniversity.ac.id', nomorWhatsApp: '083344550011', tanggalDaftar: '2026-06-18', status: 'DITERIMA', alasan: 'Ingin belajar React dari dasar.' },
    { id: 'boot-2', namaMahasiswa: 'Tiara Melati', nim: '1401225022', programStudi: 'S1 Sistem Informasi', email: 'tiara@student.telkomuniversity.ac.id', nomorWhatsApp: '083344550022', tanggalDaftar: '2026-06-18', status: 'PENDING', alasan: 'Mau membuat website organisasi.' },
    { id: 'boot-3', namaMahasiswa: 'Reza Fahlevi', nim: '1401225033', programStudi: 'S1 Rekayasa Perangkat Lunak', email: 'reza@student.telkomuniversity.ac.id', nomorWhatsApp: '083344550033', tanggalDaftar: '2026-06-19', status: 'PENDING', alasan: 'Meningkatkan skill frontend.' },
    { id: 'boot-4', namaMahasiswa: 'Annisa Rahma', nim: '1401225044', programStudi: 'S1 Informatika', email: 'annisa@student.telkomuniversity.ac.id', nomorWhatsApp: '083344550044', tanggalDaftar: '2026-06-19', status: 'DITERIMA', alasan: 'Ingin punya project portofolio.' },
    { id: 'boot-5', namaMahasiswa: 'Gilang Mahendra', nim: '1401225055', programStudi: 'S1 Sistem Komputer', email: 'gilang@student.telkomuniversity.ac.id', nomorWhatsApp: '083344550055', tanggalDaftar: '2026-06-20', status: 'DITOLAK', alasan: 'Mendaftar untuk kelas backend.' },
    { id: 'boot-6', namaMahasiswa: 'Sarah Oktavia', nim: '1401225066', programStudi: 'S1 Data Sains', email: 'sarah@student.telkomuniversity.ac.id', nomorWhatsApp: '083344550066', tanggalDaftar: '2026-06-20', status: 'PENDING', alasan: 'Ingin belajar deployment web.' },
    { id: 'boot-7', namaMahasiswa: 'Reno Wijaya', nim: '1401225077', programStudi: 'S1 Informatika', email: 'reno@student.telkomuniversity.ac.id', nomorWhatsApp: '083344550077', tanggalDaftar: '2026-06-21', status: 'DITERIMA', alasan: 'Mau ikut latihan slicing UI.' },
    { id: 'boot-8', namaMahasiswa: 'Intan Safira', nim: '1401225088', programStudi: 'S1 Sistem Informasi', email: 'intan@student.telkomuniversity.ac.id', nomorWhatsApp: '083344550088', tanggalDaftar: '2026-06-21', status: 'PENDING', alasan: 'Mau menguasai dasar HTML CSS JS.' },
    { id: 'boot-9', namaMahasiswa: 'Fikri Alamsyah', nim: '1401225099', programStudi: 'S1 Rekayasa Perangkat Lunak', email: 'fikri@student.telkomuniversity.ac.id', nomorWhatsApp: '083344550099', tanggalDaftar: '2026-06-22', status: 'PENDING', alasan: 'Ingin belajar kolaborasi Git.' },
    { id: 'boot-10', namaMahasiswa: 'Meisya Kirana', nim: '1401225100', programStudi: 'S1 Informatika', email: 'meisya@student.telkomuniversity.ac.id', nomorWhatsApp: '083344550100', tanggalDaftar: '2026-06-22', status: 'DITERIMA', alasan: 'Ingin mengikuti kelas lanjutan.' },
  ],
  'dummy-kepanitiaan-expo': [
    { id: 'kep-1', namaMahasiswa: 'Jihan Aulia', nim: '1501226011', programStudi: 'S1 Ilmu Komunikasi', email: 'jihan@student.telkomuniversity.ac.id', nomorWhatsApp: '084455660011', tanggalDaftar: '2026-06-19', status: 'PENDING', alasan: 'Ingin bergabung di divisi acara.' },
    { id: 'kep-2', namaMahasiswa: 'Arif Setiawan', nim: '1501226022', programStudi: 'S1 Manajemen', email: 'arif@student.telkomuniversity.ac.id', nomorWhatsApp: '084455660022', tanggalDaftar: '2026-06-19', status: 'DITERIMA', alasan: 'Punya pengalaman menjadi LO.' },
    { id: 'kep-3', namaMahasiswa: 'Vina Kartika', nim: '1501226033', programStudi: 'S1 Digital Public Relations', email: 'vina@student.telkomuniversity.ac.id', nomorWhatsApp: '084455660033', tanggalDaftar: '2026-06-20', status: 'PENDING', alasan: 'Tertarik menjadi humas.' },
    { id: 'kep-4', namaMahasiswa: 'Daffa Maulana', nim: '1501226044', programStudi: 'S1 Administrasi Bisnis', email: 'daffa@student.telkomuniversity.ac.id', nomorWhatsApp: '084455660044', tanggalDaftar: '2026-06-20', status: 'DITOLAK', alasan: 'Mendaftar untuk divisi sponsorship.' },
    { id: 'kep-5', namaMahasiswa: 'Nabila Sari', nim: '1501226055', programStudi: 'S1 Desain Komunikasi Visual', email: 'nabila@student.telkomuniversity.ac.id', nomorWhatsApp: '084455660055', tanggalDaftar: '2026-06-21', status: 'DITERIMA', alasan: 'Ingin masuk divisi kreatif.' },
    { id: 'kep-6', namaMahasiswa: 'Rangga Putra', nim: '1501226066', programStudi: 'S1 Teknik Industri', email: 'rangga@student.telkomuniversity.ac.id', nomorWhatsApp: '084455660066', tanggalDaftar: '2026-06-21', status: 'PENDING', alasan: 'Tertarik bagian logistik.' },
    { id: 'kep-7', namaMahasiswa: 'Siti Khadijah', nim: '1501226077', programStudi: 'S1 Akuntansi', email: 'siti@student.telkomuniversity.ac.id', nomorWhatsApp: '084455660077', tanggalDaftar: '2026-06-22', status: 'PENDING', alasan: 'Ingin membantu divisi keuangan.' },
    { id: 'kep-8', namaMahasiswa: 'Rafi Nugroho', nim: '1501226088', programStudi: 'S1 Manajemen', email: 'rafi@student.telkomuniversity.ac.id', nomorWhatsApp: '084455660088', tanggalDaftar: '2026-06-22', status: 'DITERIMA', alasan: 'Punya pengalaman koordinasi acara.' },
    { id: 'kep-9', namaMahasiswa: 'Elsa Puspita', nim: '1501226099', programStudi: 'S1 Ilmu Komunikasi', email: 'elsa@student.telkomuniversity.ac.id', nomorWhatsApp: '084455660099', tanggalDaftar: '2026-06-23', status: 'PENDING', alasan: 'Ingin menjadi MC support.' },
    { id: 'kep-10', namaMahasiswa: 'Ilham Fadli', nim: '1501226100', programStudi: 'S1 Sistem Informasi', email: 'ilham@student.telkomuniversity.ac.id', nomorWhatsApp: '084455660100', tanggalDaftar: '2026-06-23', status: 'PENDING', alasan: 'Tertarik mengelola ticketing.' },
  ],
  'dummy-webinar-data': [
    { id: 'web-1', namaMahasiswa: 'Nanda Prakoso', nim: '1601227011', programStudi: 'S1 Data Sains', email: 'nanda@student.telkomuniversity.ac.id', nomorWhatsApp: '085566770011', tanggalDaftar: '2026-06-24', status: 'PENDING', alasan: 'Ingin belajar data analytics.' },
    { id: 'web-2', namaMahasiswa: 'Aurelia Putri', nim: '1601227022', programStudi: 'S1 Informatika', email: 'aurelia@student.telkomuniversity.ac.id', nomorWhatsApp: '085566770022', tanggalDaftar: '2026-06-24', status: 'DITERIMA', alasan: 'Tertarik materi visualisasi data.' },
    { id: 'web-3', namaMahasiswa: 'Raka Firmansyah', nim: '1601227033', programStudi: 'S1 Sistem Informasi', email: 'raka@student.telkomuniversity.ac.id', nomorWhatsApp: '085566770033', tanggalDaftar: '2026-06-25', status: 'PENDING', alasan: 'Mau ikut sesi sharing praktisi.' },
  ],
  'dummy-lomba-poster': [
    { id: 'pos-1', namaMahasiswa: 'Mira Andini', nim: '1701228011', programStudi: 'S1 Desain Komunikasi Visual', email: 'mira@student.telkomuniversity.ac.id', nomorWhatsApp: '086677880011', tanggalDaftar: '2026-06-25', status: 'PENDING', alasan: 'Ingin mengirim karya poster.' },
    { id: 'pos-2', namaMahasiswa: 'Farel Nugroho', nim: '1701228022', programStudi: 'S1 Ilmu Komunikasi', email: 'farel@student.telkomuniversity.ac.id', nomorWhatsApp: '086677880022', tanggalDaftar: '2026-06-26', status: 'DITERIMA', alasan: 'Tertarik lomba desain kampanye.' },
  ],
}

function KelolaPendaftaranPage() {
  const navigate = useNavigate()
  const [organizerName, setOrganizerName] = useState(getStoredUser()?.name || 'Event Organizer')
  const [events, setEvents] = useState([])
  const [selectedEventId, setSelectedEventId] = useState(null)
  const [registrants, setRegistrants] = useState([])
  const [searchQuery, setSearchQuery] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [eventCardStart, setEventCardStart] = useState(0)
  const [isLoadingEvents, setIsLoadingEvents] = useState(true)
  const [isLoadingRegistrants, setIsLoadingRegistrants] = useState(false)
  const [updatingId, setUpdatingId] = useState(null)
  const [detailRegistrant, setDetailRegistrant] = useState(null)
  const [rejectTarget, setRejectTarget] = useState(null)
  const [rejectReason, setRejectReason] = useState('')
  const [finishConfirmEvent, setFinishConfirmEvent] = useState(null)
  const [finishedEventName, setFinishedEventName] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [toastMessage, setToastMessage] = useState('')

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

        return getKegiatanList()
      })
      .then((kegiatan) => {
        if (!kegiatan) return

        const completedIds = new Set(getCompletedEvents().map((item) => String(item.id || item.kegiatanId)))
        const displayedEvents = (kegiatan.length > 0 ? kegiatan : dummyEvents).filter((event) => !completedIds.has(String(event.id)))
        setEvents(displayedEvents)
        setSelectedEventId(displayedEvents[0]?.id ?? null)
      })
      .catch((error) => {
        const completedIds = new Set(getCompletedEvents().map((item) => String(item.id || item.kegiatanId)))
        const displayedEvents = dummyEvents.filter((event) => !completedIds.has(String(event.id)))
        setEvents(displayedEvents)
        setSelectedEventId(displayedEvents[0]?.id ?? null)
        console.warn(error.message || 'Gagal memuat data kegiatan. Menampilkan data dummy sementara.')
      })
      .finally(() => {
        setIsLoadingEvents(false)
      })
  }, [navigate])

  useEffect(() => {
    if (!selectedEventId) {
      setRegistrants([])
      return
    }

    const selectedEvent = events.find((event) => event.id === selectedEventId)

    if (selectedEvent?.isDummy) {
      setRegistrants(dummyRegistrantsByEvent[selectedEventId] || [])
      setIsLoadingRegistrants(false)
      setErrorMessage('')
      return
    }

    setIsLoadingRegistrants(true)
    setErrorMessage('')

    getPendaftarByKegiatan(selectedEventId)
      .then(setRegistrants)
      .catch((error) => {
        setRegistrants([])
        setErrorMessage(error.message || 'Gagal memuat data pendaftar.')
      })
      .finally(() => {
        setIsLoadingRegistrants(false)
      })
  }, [events, selectedEventId])

  useEffect(() => {
    if (!toastMessage) return undefined

    const timeoutId = window.setTimeout(() => setToastMessage(''), 3500)
    return () => window.clearTimeout(timeoutId)
  }, [toastMessage])

  useEffect(() => {
    setCurrentPage(1)
  }, [selectedEventId, searchQuery])

  useEffect(() => {
    setEventCardStart((currentStart) => Math.min(currentStart, Math.max(events.length - eventCardsPerPage, 0)))
  }, [events.length])

  const selectedEvent = events.find((event) => event.id === selectedEventId) || null
  const maxEventCardStart = Math.max(events.length - eventCardsPerPage, 0)
  const visibleEvents = events.slice(eventCardStart, eventCardStart + eventCardsPerPage)
  const canFinishSelectedEvent = Boolean(selectedEvent && isEventFinishedByDate(selectedEvent))
  const selectedQuota = Math.max(getEventQuota(selectedEvent), 1)
  const quotaPercent = Math.min(Math.round((registrants.length / selectedQuota) * 100), 100)
  const programDistribution = useMemo(() => buildProgramDistribution(registrants), [registrants])

  const filteredRegistrants = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    if (!query) return registrants

    return registrants.filter((registrant) =>
      [
        getRegistrantName(registrant),
        getRegistrantNim(registrant),
        getRegistrantProgram(registrant),
        getRegistrantEmail(registrant),
        registrant?.status,
      ].some((field) => String(field || '').toLowerCase().includes(query)),
    )
  }, [registrants, searchQuery])

  const totalPages = Math.max(Math.ceil(filteredRegistrants.length / registrantsPerPage), 1)
  const paginatedRegistrants = filteredRegistrants.slice(
    (currentPage - 1) * registrantsPerPage,
    currentPage * registrantsPerPage,
  )

  const handleUpdateStatus = async (pendaftaranId, status, note = '') => {
    if (selectedEvent?.isDummy) {
      setRegistrants((currentRegistrants) =>
        currentRegistrants.map((registrant) =>
          registrant.id === pendaftaranId
            ? {
                ...registrant,
                status,
                ...(status === 'DITOLAK' ? { alasanPenolakan: note, catatanPenolakan: note } : {}),
              }
            : registrant,
        ),
      )
      setToastMessage(status === 'DITERIMA' ? 'Pendaftaran mahasiswa diterima.' : 'Pendaftaran mahasiswa ditolak.')
      return
    }

    try {
      setUpdatingId(pendaftaranId)
      const updatedRegistrant = await updateStatusPendaftaran(pendaftaranId, status, note)

      setRegistrants((currentRegistrants) =>
        currentRegistrants.map((registrant) =>
          registrant.id === pendaftaranId
            ? {
                ...registrant,
                ...(updatedRegistrant || {}),
                status,
                ...(status === 'DITOLAK' ? { alasanPenolakan: note, catatanPenolakan: note } : {}),
              }
            : registrant,
        ),
      )
      setToastMessage(status === 'DITERIMA' ? 'Pendaftaran mahasiswa diterima.' : 'Pendaftaran mahasiswa ditolak.')
    } catch (error) {
      setErrorMessage(error.message || 'Gagal memperbarui status pendaftaran.')
    } finally {
      setUpdatingId(null)
    }
  }

  const handleFinishEvent = () => {
    if (!finishConfirmEvent) return

    saveCompletedEvent(finishConfirmEvent, registrants)

    setEvents((currentEvents) => {
      const nextEvents = currentEvents.filter((event) => String(event.id) !== String(finishConfirmEvent.id))
      setSelectedEventId(nextEvents[0]?.id ?? null)
      return nextEvents
    })
    setFinishedEventName(finishConfirmEvent.namaKegiatan || finishConfirmEvent.name || '-')
    setFinishConfirmEvent(null)
  }

  const handleOpenRejectModal = (registrant) => {
    setRejectTarget(registrant)
    setRejectReason('')
    setErrorMessage('')
  }

  const handleConfirmReject = async () => {
    if (!rejectReason.trim()) {
      setErrorMessage('Alasan penolakan wajib diisi.')
      return
    }

    await handleUpdateStatus(rejectTarget.id, 'DITOLAK', rejectReason.trim())
    setRejectTarget(null)
    setRejectReason('')
  }

  return (
    <EOLayout title="Kelola Pendaftaran" organizerName={organizerName} lockViewport>
      <Toast message={toastMessage} onClose={() => setToastMessage('')} />

      <div className="grid h-full min-h-0 gap-0 overflow-hidden xl:grid-cols-[minmax(0,1fr)_338px]">
        <main className="min-h-0 overflow-y-auto bg-[#F4F3FC] px-5 py-6 lg:px-8 lg:py-8">
          <section className="mb-7 pt-3">
            <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <h2 className="text-[21px] font-bold leading-tight text-[#202433]">Kelola Pendaftaran</h2>
                <p className="mt-1 text-[13px] font-semibold text-[#9BA2B5]">
                  Pilih kegiatan untuk melihat dan mengelola mahasiswa yang mendaftar.
                </p>
              </div>
              <div className="flex h-12 w-full items-center rounded-[8px] bg-white px-4 shadow-[0_12px_30px_rgba(83,104,234,0.08)] lg:w-[330px]">
                <Search className="h-5 w-5 text-[#5368EA]" strokeWidth={2.4} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Cari nama, NIM, status..."
                  className="h-full min-w-0 flex-1 bg-transparent px-3 text-[13px] font-semibold text-[#202433] outline-none placeholder:text-[#A7ADBC]"
                />
              </div>
            </div>

            {events.length > eventCardsPerPage ? (
              <div className="mb-3 flex items-center justify-end gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={eventCardStart === 0}
                    onClick={() => setEventCardStart((currentStart) => Math.max(currentStart - eventCardsPerPage, 0))}
                    className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-white text-[#5368EA] shadow-[0_10px_24px_rgba(83,104,234,0.08)] transition hover:-translate-y-0.5 hover:bg-[#5368EA] hover:text-white hover:shadow-[0_14px_28px_rgba(83,104,234,0.22)] disabled:cursor-not-allowed disabled:text-[#C4C9D6] disabled:shadow-none disabled:hover:translate-y-0 disabled:hover:bg-white"
                    aria-label="Lihat kegiatan sebelumnya"
                  >
                    <ChevronLeft className="h-5 w-5" strokeWidth={2.5} />
                  </button>
                  <button
                    type="button"
                    disabled={eventCardStart >= maxEventCardStart}
                    onClick={() => setEventCardStart((currentStart) => Math.min(currentStart + eventCardsPerPage, maxEventCardStart))}
                    className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-white text-[#5368EA] shadow-[0_10px_24px_rgba(83,104,234,0.08)] transition hover:-translate-y-0.5 hover:bg-[#5368EA] hover:text-white hover:shadow-[0_14px_28px_rgba(83,104,234,0.22)] disabled:cursor-not-allowed disabled:text-[#C4C9D6] disabled:shadow-none disabled:hover:translate-y-0 disabled:hover:bg-white"
                    aria-label="Lihat kegiatan berikutnya"
                  >
                    <ChevronRight className="h-5 w-5" strokeWidth={2.5} />
                  </button>
                </div>
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
              {isLoadingEvents ? (
                <EmptyCard text="Memuat kegiatan..." />
              ) : null}

              {!isLoadingEvents && events.length === 0 ? (
                <EmptyCard text="Belum ada kegiatan yang dibuat." />
              ) : null}

              {!isLoadingEvents &&
                visibleEvents.map((event) => {
                  const isSelected = event.id === selectedEventId

                  return (
                    <button
                      key={event.id}
                      type="button"
                      onClick={() => setSelectedEventId(event.id)}
                      className={`min-h-[122px] rounded-[8px] bg-white p-4 text-left transition ${
                        isSelected
                          ? 'ring-2 ring-[#5368EA] shadow-[0_18px_38px_rgba(83,104,234,0.16)]'
                          : 'shadow-[0_14px_32px_rgba(31,37,64,0.06)] hover:-translate-y-0.5 hover:shadow-[0_18px_38px_rgba(31,37,64,0.1)]'
                      }`}
                    >
                      <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-[8px] bg-[#F0F3FF] text-[#5368EA]">
                        <CalendarDays className="h-5 w-5" strokeWidth={2.4} />
                      </div>
                      <p className="line-clamp-1 text-[14px] font-extrabold text-[#202433]">{event.namaKegiatan || event.name || '-'}</p>
                      <div className="mt-2 flex items-center justify-between gap-3 text-[11px] font-bold text-[#9BA2B5]">
                        <span>{formatCategory(event.kategori)}</span>
                        <span>{getRegistrantCount(event)} pendaftar</span>
                      </div>
                    </button>
                  )
                })}
            </div>
          </section>

          {errorMessage ? (
            <div className="mb-5 rounded-[8px] bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">
              {errorMessage}
            </div>
          ) : null}

          <section>
            <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h3 className="text-[21px] font-bold leading-tight text-[#202433]">Daftar Pendaftar</h3>
                <p className="mt-1 text-[13px] font-semibold text-[#9BA2B5]">
                  {selectedEvent
                    ? `${selectedEvent.namaKegiatan || selectedEvent.name || '-'} - ${filteredRegistrants.length} pendaftar ditampilkan`
                    : 'Pilih kegiatan untuk menampilkan data mahasiswa.'}
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <span className="w-fit rounded-[8px] bg-white px-5 py-3 text-[13px] font-extrabold text-[#5368EA] shadow-[0_12px_30px_rgba(83,104,234,0.08)]">
                  {registrants.length} pendaftar
                </span>
                {selectedEvent ? (
                  <button
                    type="button"
                    disabled={!canFinishSelectedEvent}
                    onClick={() => setFinishConfirmEvent(selectedEvent)}
                    className="inline-flex h-[44px] items-center justify-center gap-2 rounded-[8px] bg-[#16A34A] px-4 text-[13px] font-extrabold text-white shadow-[0_12px_30px_rgba(22,163,74,0.16)] transition hover:bg-[#138A40] disabled:cursor-not-allowed disabled:bg-[#E7EAF4] disabled:text-[#A5ABBA] disabled:shadow-none"
                    title={canFinishSelectedEvent ? 'Tandai kegiatan selesai' : 'Tombol aktif setelah tanggal selesai kegiatan lewat'}
                  >
                    <Archive className="h-4 w-4" strokeWidth={2.4} />
                    {canFinishSelectedEvent ? 'Selesaikan' : 'Belum selesai'}
                  </button>
                ) : null}
              </div>
            </div>

            <div className="overflow-hidden rounded-[8px] bg-white shadow-[0_16px_42px_rgba(31,37,64,0.08)]">
              <div className="overflow-hidden">
                <table className="w-full table-fixed text-left">
                  <thead>
                    <tr className="border-b border-[#EEF0F7] text-[12px] font-extrabold text-[#A5ABBA]">
                      <th className="w-[29%] px-5 py-5">Nama Mahasiswa</th>
                      <th className="w-[15%] px-4 py-5">NIM</th>
                      <th className="w-[17%] px-4 py-5">Tanggal Daftar</th>
                      <th className="w-[14%] px-4 py-5">Status</th>
                      <th className="w-[25%] px-4 py-5 text-left">Kelola Peserta</th>
                    </tr>
                  </thead>
                  <tbody>
                    {!selectedEvent ? (
                      <TableEmptyRow text="Pilih kegiatan terlebih dahulu." />
                    ) : null}

                    {selectedEvent && isLoadingRegistrants ? (
                      <TableEmptyRow text="Memuat data pendaftar..." />
                    ) : null}

                    {selectedEvent && !isLoadingRegistrants && filteredRegistrants.length === 0 ? (
                      <TableEmptyRow text="Belum ada mahasiswa yang mendaftar di kegiatan ini." />
                    ) : null}

                  {selectedEvent &&
                    !isLoadingRegistrants &&
                    paginatedRegistrants.map((registrant) => {
                        const statusMeta = getStatusMeta(registrant.status)
                        const isUpdating = updatingId === registrant.id

                        return (
                          <tr key={registrant.id} className="h-[70px] border-b border-[#EEF0F7] last:border-b-0">
                            <td className="px-5 py-4 align-middle">
                              <div className="flex min-w-0 items-center gap-3">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F0F3FF] text-[#5368EA]">
                                  <UserRound className="h-4 w-4" strokeWidth={2.4} />
                                </div>
                                <div className="min-w-0">
                                  <p className="truncate text-[13px] font-extrabold text-[#202433]">{getRegistrantName(registrant)}</p>
                                  <p className="mt-1 truncate text-[11px] font-bold text-[#A5ABBA]">{getRegistrantProgram(registrant)}</p>
                                </div>
                              </div>
                            </td>
                            <td className="whitespace-nowrap px-4 py-4 align-middle text-[12px] font-bold text-[#596174]">{getRegistrantNim(registrant)}</td>
                            <td className="whitespace-nowrap px-4 py-4 align-middle text-[12px] font-bold text-[#596174]">{formatDate(getRegisteredDate(registrant))}</td>
                            <td className="px-4 py-4 align-middle">
                              <span className={`inline-flex h-8 items-center text-left text-[11px] font-extrabold ${statusMeta.className}`}>
                                {statusMeta.label}
                              </span>
                            </td>
                            <td className="px-4 py-4 align-middle">
                              <div className="flex justify-start gap-1.5">
                                <button
                                  type="button"
                                  disabled={isUpdating || registrant.status === 'DITOLAK'}
                                  onClick={() => handleOpenRejectModal(registrant)}
                                  className="inline-flex h-9 w-[68px] items-center justify-center gap-1 rounded-[6px] bg-[#C91616] text-[11px] font-extrabold text-white transition hover:bg-[#AA1010] disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  <X className="h-3.5 w-3.5" strokeWidth={2.6} />
                                  Tolak
                                </button>
                                <button
                                  type="button"
                                  disabled={isUpdating || registrant.status === 'DITERIMA'}
                                  onClick={() => handleUpdateStatus(registrant.id, 'DITERIMA')}
                                  className="inline-flex h-9 w-[76px] items-center justify-center gap-1 rounded-[6px] bg-[#16A34A] text-[11px] font-extrabold text-white transition hover:bg-[#138A40] disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  <Check className="h-3.5 w-3.5" strokeWidth={2.6} />
                                  Terima
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDetailRegistrant(registrant)}
                                  className="inline-flex h-9 w-[76px] items-center justify-center gap-1 rounded-[6px] bg-[#F0F3FF] text-[11px] font-extrabold text-[#0D329D] transition hover:bg-[#E6EBFF]"
                                >
                                  <Eye className="h-3.5 w-3.5" strokeWidth={2.4} />
                                  Detail
                                </button>
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                  </tbody>
                </table>
              </div>
              {selectedEvent && !isLoadingRegistrants && filteredRegistrants.length > registrantsPerPage ? (
                <TablePagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  totalItems={filteredRegistrants.length}
                  perPage={registrantsPerPage}
                  onPageChange={setCurrentPage}
                />
              ) : null}
            </div>
          </section>
        </main>

        <aside className="hidden h-screen overflow-hidden bg-white px-5 py-7 xl:block">
          <StatsPanel
            selectedEvent={selectedEvent}
            registrants={registrants}
            quota={selectedQuota}
            quotaPercent={quotaPercent}
            programDistribution={programDistribution}
          />
        </aside>
      </div>

      {detailRegistrant ? (
        <DetailModal
          registrant={detailRegistrant}
          eventName={selectedEvent?.namaKegiatan || selectedEvent?.name || '-'}
          onClose={() => setDetailRegistrant(null)}
        />
      ) : null}

      {finishConfirmEvent ? (
        <ConfirmFinishModal
          event={finishConfirmEvent}
          registrantsCount={registrants.length}
          onCancel={() => setFinishConfirmEvent(null)}
          onConfirm={handleFinishEvent}
        />
      ) : null}

      {rejectTarget ? (
        <RejectReasonModal
          registrant={rejectTarget}
          reason={rejectReason}
          isSaving={updatingId === rejectTarget.id}
          onChange={setRejectReason}
          onCancel={() => {
            setRejectTarget(null)
            setRejectReason('')
          }}
          onConfirm={handleConfirmReject}
        />
      ) : null}

      {finishedEventName ? (
        <FinishSuccessModal
          eventName={finishedEventName}
          onClose={() => setFinishedEventName('')}
          onOpenHistory={() => navigate('/event-organizer/riwayat')}
        />
      ) : null}
    </EOLayout>
  )
}

function EmptyCard({ text }) {
  return (
    <div className="rounded-[8px] bg-white p-6 text-center text-sm font-semibold text-[#9BA2B5] shadow-[0_14px_32px_rgba(31,37,64,0.06)]">
      {text}
    </div>
  )
}

function TableEmptyRow({ text }) {
  return (
    <tr>
      <td colSpan={5} className="px-8 py-16 text-center text-sm font-extrabold text-[#A5ABBA]">
        {text}
      </td>
    </tr>
  )
}

function TablePagination({ currentPage, totalPages, totalItems, perPage, onPageChange }) {
  const startItem = (currentPage - 1) * perPage + 1
  const endItem = Math.min(currentPage * perPage, totalItems)
  const pages = getVisiblePages(currentPage, totalPages)

  return (
    <div className="flex flex-col gap-4 border-t border-[#EEF0F7] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-xs font-bold text-[#A5ABBA]">
        Menampilkan {startItem}-{endItem} dari {totalItems} pendaftar
      </p>

      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={currentPage === 1}
          onClick={() => onPageChange(currentPage - 1)}
          className="flex h-9 w-9 items-center justify-center rounded-[8px] text-[#596174] transition hover:bg-[#F0F3FF] disabled:cursor-not-allowed disabled:text-[#C4C9D6]"
          aria-label="Halaman sebelumnya"
        >
          <ChevronLeft className="h-5 w-5" strokeWidth={2.5} />
        </button>

        {pages.map((page, index) =>
          page === 'ellipsis' ? (
            <span key={`ellipsis-${index}`} className="flex h-9 w-9 items-center justify-center text-sm font-extrabold text-[#596174]">
              ...
            </span>
          ) : (
            <button
              key={page}
              type="button"
              onClick={() => onPageChange(page)}
              className={`flex h-9 min-w-[36px] items-center justify-center rounded-[8px] px-3 text-sm font-extrabold transition ${
                page === currentPage
                  ? 'bg-[#0D329D] text-white shadow-[0_10px_22px_rgba(13,50,157,0.22)]'
                  : 'text-[#596174] hover:bg-[#F0F3FF] hover:text-[#0D329D]'
              }`}
            >
              {page}
            </button>
          ),
        )}

        <button
          type="button"
          disabled={currentPage === totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          className="flex h-9 w-9 items-center justify-center rounded-[8px] text-[#596174] transition hover:bg-[#F0F3FF] disabled:cursor-not-allowed disabled:text-[#C4C9D6]"
          aria-label="Halaman berikutnya"
        >
          <ChevronRight className="h-5 w-5" strokeWidth={2.5} />
        </button>
      </div>
    </div>
  )
}

function getVisiblePages(currentPage, totalPages) {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, index) => index + 1)
  }

  if (currentPage <= 3) return [1, 2, 3, 'ellipsis', totalPages]
  if (currentPage >= totalPages - 2) return [1, 'ellipsis', totalPages - 2, totalPages - 1, totalPages]

  return [1, 'ellipsis', currentPage, 'ellipsis', totalPages]
}

function StatsPanel({ selectedEvent, registrants, quota, quotaPercent, programDistribution }) {
  const quotaGradient = `conic-gradient(#5368EA 0deg ${quotaPercent * 3.6}deg, #EEF0F7 ${quotaPercent * 3.6}deg 360deg)`
  const programGradient = buildDonutGradient(programDistribution, registrants.length)
  const acceptedCount = registrants.filter((registrant) => String(registrant.status || '').toUpperCase() === 'DITERIMA').length
  const pendingCount = registrants.filter((registrant) => String(registrant.status || 'PENDING').toUpperCase() === 'PENDING').length
  const rejectedCount = registrants.filter((registrant) => String(registrant.status || '').toUpperCase() === 'DITOLAK').length

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="min-h-0 overflow-y-auto pr-1">
        <section className="mb-6 pt-3">
          <div className="mb-4">
            <div>
              <h3 className="text-[20px] font-bold leading-tight text-[#202433]">Target Kuota</h3>
              <p className="mt-1 text-xs font-extrabold text-[#A5ABBA]">{selectedEvent?.namaKegiatan || selectedEvent?.name || 'Pilih kegiatan'}</p>
            </div>
          </div>

          <div className="px-5 py-6">
            <div className="mx-auto flex h-40 w-40 items-center justify-center rounded-full" style={{ background: quotaGradient }}>
              <div className="flex h-[112px] w-[112px] flex-col items-center justify-center rounded-full bg-white">
                <p className="text-[26px] font-extrabold text-[#202433]">{quotaPercent}%</p>
                <p className="text-[11px] font-extrabold text-[#A5ABBA]">terisi</p>
              </div>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <MiniStat label="Pendaftar" value={registrants.length} />
              <MiniStat label="Kuota" value={quota} />
            </div>
          </div>
        </section>

        <section className="mb-6">
          <div className="mb-4">
            <h3 className="text-[20px] font-bold leading-tight text-[#202433]">Jurusan Pendaftar</h3>
          </div>

          <div className="px-5 py-6">
            <div className="mx-auto flex h-40 w-40 items-center justify-center rounded-full" style={{ background: programGradient }}>
              <div className="flex h-[92px] w-[92px] flex-col items-center justify-center rounded-full bg-white">
                <p className="text-[25px] font-extrabold text-[#202433]">{registrants.length}</p>
                <p className="text-[11px] font-extrabold text-[#A5ABBA]">total</p>
              </div>
            </div>

            <div className="mt-5 space-y-3">
              {programDistribution.length > 0 ? (
                programDistribution.slice(0, 6).map((item) => (
                  <div key={item.program} className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
                      <p className="truncate text-xs font-extrabold text-[#596174]">{item.program}</p>
                    </div>
                    <p className="text-xs font-extrabold text-[#202433]">{item.count}</p>
                  </div>
                ))
              ) : (
                <p className="text-center text-xs font-extrabold text-[#A5ABBA]">Belum ada pendaftar</p>
              )}
            </div>
          </div>
        </section>

        <section>
          <h3 className="mb-4 text-[20px] font-bold leading-tight text-[#202433]">Ringkasan</h3>
          <div className="grid grid-cols-3 gap-3">
            <MiniStat icon={Check} label="Diterima" value={acceptedCount} tone="green" />
            <MiniStat icon={Clock3} label="Menunggu" value={pendingCount} tone="amber" />
            <MiniStat icon={X} label="Ditolak" value={rejectedCount} tone="red" />
          </div>
        </section>
      </div>
    </div>
  )
}

function MiniStat({ icon: Icon, label, value, tone = 'blue' }) {
  const toneClass = {
    blue: 'bg-[#F0F3FF] text-[#5368EA]',
    green: 'bg-[#E9F9EF] text-[#16A34A]',
    amber: 'bg-[#FFF4D6] text-[#D19000]',
    red: 'bg-[#FFE5E5] text-[#C91616]',
  }[tone]

  return (
    <div className="rounded-[8px] bg-white px-3 py-3 text-center">
      {Icon ? (
        <div className={`mx-auto mb-2 flex h-8 w-8 items-center justify-center rounded-full ${toneClass}`}>
          <Icon className="h-4 w-4" strokeWidth={2.6} />
        </div>
      ) : null}
      <p className="mt-1 text-xl font-extrabold text-[#202433]">{value}</p>
      <p className="mt-1 text-[11px] font-extrabold text-[#A5ABBA]">{label}</p>
    </div>
  )
}

function DetailModal({ registrant, eventName, onClose }) {
  const statusMeta = getStatusMeta(registrant.status)
  const rejectionNote = registrant.alasanPenolakan || registrant.catatanPenolakan || registrant.rejectionReason || '-'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#171B29]/35 px-4 py-8">
      <div className="w-full max-w-xl rounded-[10px] bg-white p-6 shadow-[0_24px_64px_rgba(23,27,41,0.25)]">
        <div className="relative mb-5">
          <div className="px-12 text-center">
            <h3 className="text-lg font-bold text-[#202433]">Detail Pendaftar</h3>
            <p className="mt-1 text-xs font-semibold text-[#9BA2B5]">{eventName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="absolute right-0 top-0 flex h-9 w-9 items-center justify-center rounded-[8px] bg-[#F4F3FC] text-[#596174]"
            aria-label="Tutup detail pendaftar"
          >
            <X className="h-5 w-5" strokeWidth={2.4} />
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <DetailItem label="Nama" value={getRegistrantName(registrant)} />
          <DetailItem label="NIM" value={getRegistrantNim(registrant)} />
          <DetailItem label="Program Studi" value={getRegistrantProgram(registrant)} />
          <DetailItem label="Tanggal Daftar" value={formatDate(getRegisteredDate(registrant))} />
          <DetailItem label="Email" value={getRegistrantEmail(registrant)} />
          <DetailItem label="WhatsApp" value={getRegistrantPhone(registrant)} />
        </div>

        <div className="mt-4 rounded-[8px] bg-[#F7F8FE] p-4">
          <p className="text-xs font-extrabold uppercase text-[#A5ABBA]">Status</p>
          <span className={`mt-2 block text-left text-xs font-extrabold ${statusMeta.className}`}>
            {statusMeta.label}
          </span>
        </div>

        <div className="mt-4 rounded-[8px] bg-[#F7F8FE] p-4">
          <p className="text-xs font-extrabold uppercase text-[#A5ABBA]">Alasan Ditolak</p>
          <p className="mt-2 text-sm font-semibold leading-relaxed text-[#596174]">{rejectionNote}</p>
        </div>
      </div>
    </div>
  )
}

function RejectReasonModal({ registrant, reason, isSaving, onChange, onCancel, onConfirm }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#171B29]/45 px-4 py-8">
      <div className="w-full max-w-lg rounded-[10px] bg-white p-6 shadow-[0_24px_64px_rgba(23,27,41,0.25)]">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h3 className="text-xl font-bold text-[#202433]">Alasan Penolakan</h3>
            <p className="mt-1 text-sm font-semibold text-[#9BA2B5]">
              {getRegistrantName(registrant)} - {getRegistrantNim(registrant)}
            </p>
          </div>
          <button type="button" onClick={onCancel} className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-[#F4F3FC] text-[#596174]" aria-label="Tutup alasan penolakan">
            <X className="h-5 w-5" strokeWidth={2.4} />
          </button>
        </div>

        <label className="block">
          <span className="mb-2 block text-sm font-bold text-[#202433]">Catatan untuk mahasiswa</span>
          <textarea
            value={reason}
            onChange={(event) => onChange(event.target.value)}
            rows={5}
            className="w-full resize-none rounded-[8px] border border-[#D7DCEB] bg-white px-4 py-3 text-sm font-semibold leading-relaxed text-[#596174] outline-none transition focus:border-[#5368EA]"
            placeholder="Contoh: Berkas belum lengkap, KTM tidak valid, atau data pendaftaran belum sesuai."
          />
        </label>

        <p className="mt-3 text-xs font-semibold leading-relaxed text-[#9BA2B5]">
          Catatan ini wajib diisi agar mahasiswa tahu alasan pendaftarannya ditolak.
        </p>

        <div className="mt-6 flex justify-end gap-3">
          <button type="button" onClick={onCancel} className="h-11 rounded-[8px] bg-[#F2F4FA] px-5 text-sm font-bold text-[#596174]">
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isSaving || !reason.trim()}
            className="h-11 rounded-[8px] bg-[#C91616] px-5 text-sm font-bold text-white shadow-[0_12px_28px_rgba(201,22,22,0.18)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSaving ? 'Menyimpan...' : 'Tolak Pendaftar'}
          </button>
        </div>
      </div>
    </div>
  )
}

function ConfirmFinishModal({ event, registrantsCount, onCancel, onConfirm }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#171B29]/45 px-4 py-8">
      <div className="w-full max-w-md rounded-[10px] bg-white p-6 shadow-[0_24px_64px_rgba(23,27,41,0.25)]">
        <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-[#E9F9EF] text-[#16A34A]">
          <Archive className="h-6 w-6" strokeWidth={2.5} />
        </div>
        <h3 className="text-xl font-bold text-[#202433]">Selesaikan kegiatan ini?</h3>
        <p className="mt-3 text-sm font-semibold leading-relaxed text-[#596174]">
          Kegiatan <span className="font-extrabold text-[#202433]">{event.namaKegiatan || event.name || '-'}</span> akan dipindahkan dari Pendaftaran ke Riwayat sebagai arsip. Data {registrantsCount} pendaftar tetap tersimpan di riwayat.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" onClick={onCancel} className="h-11 rounded-[8px] bg-[#F2F4FA] px-5 text-sm font-bold text-[#596174]">
            Tidak
          </button>
          <button type="button" onClick={onConfirm} className="h-11 rounded-[8px] bg-[#16A34A] px-5 text-sm font-bold text-white shadow-[0_12px_28px_rgba(22,163,74,0.18)]">
            Iya, Selesaikan
          </button>
        </div>
      </div>
    </div>
  )
}

function FinishSuccessModal({ eventName, onClose, onOpenHistory }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#171B29]/45 px-4 py-8">
      <div className="w-full max-w-md rounded-[10px] bg-white p-6 text-center shadow-[0_24px_64px_rgba(23,27,41,0.25)]">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-[#E9F9EF] text-[#16A34A]">
          <CheckCircle2 className="h-8 w-8" strokeWidth={2.5} />
        </div>
        <h3 className="text-xl font-bold text-[#202433]">Selamat, kegiatan terselesaikan</h3>
        <p className="mt-3 text-sm font-semibold leading-relaxed text-[#596174]">
          {eventName} sudah dipindahkan ke Riwayat dan dapat dilihat kembali sebagai arsip kegiatan.
        </p>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <button type="button" onClick={onClose} className="h-11 rounded-[8px] bg-[#F2F4FA] px-5 text-sm font-bold text-[#596174]">
            Tutup
          </button>
          <button type="button" onClick={onOpenHistory} className="h-11 rounded-[8px] bg-[#5368EA] px-5 text-sm font-bold text-white shadow-[0_12px_28px_rgba(83,104,234,0.22)]">
            Lihat Riwayat
          </button>
        </div>
      </div>
    </div>
  )
}

function DetailItem({ label, value }) {
  return (
    <div className="rounded-[8px] bg-[#F7F8FE] p-4">
      <p className="text-xs font-extrabold uppercase text-[#A5ABBA]">{label}</p>
      <p className="mt-1 break-words text-sm font-bold text-[#202433]">{value || '-'}</p>
    </div>
  )
}

export default KelolaPendaftaranPage
