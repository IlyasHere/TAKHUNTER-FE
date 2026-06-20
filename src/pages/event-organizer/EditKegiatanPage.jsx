import { ArrowLeft, CalendarDays, Clock, CloudUpload, LockKeyhole, MapPin, Save, Ticket, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { checkAuth } from '../../services/authService'
import { getKegiatanDetail, updateKegiatan } from '../../services/kegiatanService'
import { addStoredNotification } from '../../utils/notificationStore'
import EOLayout from './components/EOLayout'
import { getBannerUrl, getRegistrantCount, toTimeInput } from './detailUtils'

const getStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem('user')) || null
  } catch {
    return null
  }
}

const MAX_BANNER_SIZE_MB = 2
const MAX_BANNER_SIZE_BYTES = MAX_BANNER_SIZE_MB * 1024 * 1024
const EO_TOAST_STORAGE_KEY = 'eoToastMessage'
const ALLOWED_BANNER_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const CATEGORY_OPTIONS = [
  { value: 'SEMINAR', label: 'Seminar' },
  { value: 'BOOTCAMP', label: 'Bootcamp' },
  { value: 'LOMBA', label: 'Lomba' },
  { value: 'KEPANITIAAN', label: 'Kepanitiaan' },
]
const LEVEL_OPTIONS = [
  { value: 'UNIVERSITAS', label: 'Universitas' },
  { value: 'REGIONAL', label: 'Regional' },
  { value: 'NASIONAL', label: 'Nasional' },
  { value: 'INTERNASIONAL', label: 'Internasional' },
]
const MODE_OPTIONS = [
  { value: 'OFFLINE', label: 'Offline' },
  { value: 'ONLINE', label: 'Online' },
  { value: 'HYBRID', label: 'Hybrid' },
]
const STATUS_OPTIONS = ['DRAFT', 'AKTIF']
const POINT_OPTIONS = Array.from({ length: 20 }, (_, index) => String(index + 1))

const requiredFields = {
  namaKegiatan: 'Nama kegiatan wajib diisi.',
  deskripsi: 'Deskripsi wajib diisi.',
  kategori: 'Kategori wajib dipilih.',
  tingkatKegiatan: 'Tingkat kegiatan wajib dipilih.',
  poinTak: 'Poin TAK wajib diisi.',
  statusKegiatan: 'Status kegiatan wajib dipilih.',
  tanggalMulai: 'Tanggal mulai kegiatan wajib diisi.',
  tanggalSelesai: 'Tanggal selesai kegiatan wajib diisi.',
  waktuMulai: 'Waktu mulai kegiatan wajib diisi.',
  waktuSelesai: 'Waktu selesai kegiatan wajib diisi.',
  modeKegiatan: 'Mode kegiatan wajib dipilih.',
  lokasi: 'Lokasi wajib diisi.',
  pendaftaranMulai: 'Tanggal pembukaan pendaftaran wajib diisi.',
  pendaftaranSelesai: 'Tanggal penutupan pendaftaran wajib diisi.',
  kuotaPeserta: 'Kuota peserta wajib diisi.',
}

const normalizeOptionValue = (value) => String(value || '').trim().toUpperCase()

const getOptionValue = (value, options) => {
  const normalizedValue = normalizeOptionValue(value)
  return options.find((option) => option.value === normalizedValue || normalizeOptionValue(option.label) === normalizedValue)?.value || ''
}

const firstFilled = (...values) => values.find((value) => value !== undefined && value !== null && String(value).trim() !== '')

const toDateInput = (value) => {
  if (!value) return ''
  return String(value).slice(0, 10)
}

const isValidOptionalQuota = (value) => {
  if (value === '') return true

  const quota = Number(value)
  return Number.isInteger(quota) && quota >= 1
}

const isValidDateValue = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(new Date(`${value}T00:00:00`).getTime())

const isValidTimeValue = (value) => /^\d{2}:\d{2}$/.test(value)

const isValidPointValue = (value) => {
  if (value === '') return false

  const point = Number(value)
  return Number.isInteger(point) && point >= 1 && point <= 20
}

function Field({ label, required = false, children, className = '', error = '' }) {
  return (
    <label className={`block ${className}`}>
      <span className="text-[13px] font-bold text-[#3A4050]">
        {label} {required ? <span className="text-[#DC1717]">*</span> : null}
      </span>
      <div className="mt-2">{children}</div>
      {error ? <p className="mt-2 text-xs font-extrabold text-[#DC1717]">{error}</p> : null}
    </label>
  )
}

function fieldClass(extra = '', hasError = false, locked = false) {
  return `h-[48px] w-full rounded-[10px] border ${hasError ? 'border-[#DC1717] bg-[#FFF7F7] focus:border-[#DC1717] focus:ring-[#FFE1E1]' : 'border-[#D8DDEB] bg-white focus:border-[#5368EA] focus:ring-[#E5E8FF]'} px-4 text-[14px] font-medium text-[#202433] outline-none transition placeholder:text-[#A3A9B8] focus:ring-4 ${locked ? 'cursor-not-allowed bg-[#ECEFF7] text-[#747B8E]' : ''} ${extra}`
}

function SectionHeader({ number, title }) {
  return (
    <div className="mb-6 flex items-center gap-3">
      <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#C9C8F7] text-sm font-bold text-[#5368EA]">
        {number}
      </span>
      <h3 className="text-[22px] font-bold text-[#5368EA]">{title}</h3>
    </div>
  )
}

function EditKegiatanPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [organizerName, setOrganizerName] = useState(getStoredUser()?.name || 'Event Organizer')
  const [bannerFile, setBannerFile] = useState(null)
  const [currentBannerUrl, setCurrentBannerUrl] = useState('')
  const [registrantCount, setRegistrantCount] = useState(0)
  const [form, setForm] = useState({
    namaKegiatan: '',
    deskripsi: '',
    kategori: '',
    tingkatKegiatan: '',
    poinTak: '',
    statusKegiatan: 'PILIHAN',
    statusPublikasi: 'DRAFT',
    tanggalMulai: '',
    tanggalSelesai: '',
    waktuMulai: '',
    waktuSelesai: '',
    modeKegiatan: '',
    lokasi: '',
    kuotaPeserta: '',
    pendaftaranMulai: '',
    pendaftaranSelesai: '',
  })
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [debugError, setDebugError] = useState(null)
  const [fieldErrors, setFieldErrors] = useState({})

  const isLockedByRegistrants = registrantCount > 0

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
        return getKegiatanDetail(id)
      })
      .then((response) => {
        const event = response?.data || response?.kegiatan || response
        if (!event) return

        const wajib = firstFilled(event.wajib, event.isWajib, event.isMandatory)
        const statusKegiatan = normalizeOptionValue(firstFilled(event.statusKegiatan, event.statusWajib, event.jenisStatus, event.type)) || (wajib ? 'WAJIB' : 'PILIHAN')
        const tanggalMulai = toDateInput(firstFilled(event.tanggalMulai, event.tanggal, event.date, event.startDate))
        const tanggalSelesai = toDateInput(firstFilled(event.tanggalSelesai, event.tanggalAkhir, event.endDate, event.tanggal, event.date, tanggalMulai))
        const waktuMulai = toTimeInput(firstFilled(event.waktuMulai, event.waktu, event.time, event.startTime))
        const waktuSelesai = toTimeInput(firstFilled(event.waktuSelesai, event.waktuAkhir, event.endTime, event.waktu, event.time))
        const pendaftaranMulai = toDateInput(firstFilled(
          event.pendaftaranMulai,
          event.tanggalPendaftaranMulai,
          event.pendaftaranDibuka,
          event.registrationStartDate,
        ))
        const pendaftaranSelesai = toDateInput(firstFilled(
          event.pendaftaranSelesai,
          event.tanggalPendaftaranSelesai,
          event.pendaftaranDitutup,
          event.batasPendaftaran,
          event.registrationEndDate,
        ))

        setForm({
          namaKegiatan: firstFilled(event.namaKegiatan, event.name, event.title) || '',
          deskripsi: firstFilled(event.deskripsi, event.description) || '',
          kategori: getOptionValue(firstFilled(event.kategori, event.category), CATEGORY_OPTIONS),
          tingkatKegiatan: getOptionValue(firstFilled(event.tingkatKegiatan, event.tingkat, event.level), LEVEL_OPTIONS),
          poinTak: String(firstFilled(event.poinTak, event.pointTak, event.points) ?? ''),
          statusKegiatan: statusKegiatan === 'WAJIB' ? 'WAJIB' : 'PILIHAN',
          statusPublikasi: event.statusPublikasi || 'DRAFT',
          tanggalMulai,
          tanggalSelesai,
          waktuMulai,
          waktuSelesai,
          modeKegiatan: getOptionValue(firstFilled(event.modeKegiatan, event.mode, event.eventMode), MODE_OPTIONS),
          lokasi: firstFilled(event.lokasi, event.location) || '',
          kuotaPeserta: String(firstFilled(event.kuotaPeserta, event.kuota, event.quota, event.targetKuota) ?? ''),
          pendaftaranMulai,
          pendaftaranSelesai,
        })
        setCurrentBannerUrl(getBannerUrl(event))
        setRegistrantCount(getRegistrantCount(event))
      })
      .catch((error) => setErrorMessage(error.message || 'Gagal memuat data kegiatan.'))
      .finally(() => setIsLoading(false))
  }, [id, navigate])

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((currentForm) => ({ ...currentForm, [name]: value }))
    setFieldErrors((currentErrors) => ({ ...currentErrors, [name]: '' }))
    setErrorMessage('')
    setDebugError(null)
  }

  const handleBannerChange = (event) => {
    const file = event.target.files?.[0]

    setFieldErrors((currentErrors) => ({ ...currentErrors, banner: '' }))

    if (file && !ALLOWED_BANNER_TYPES.includes(file.type)) {
      event.target.value = ''
      setBannerFile(null)
      setFieldErrors((currentErrors) => ({
        ...currentErrors,
        banner: 'Poster harus berupa gambar JPG, PNG, atau WebP.',
      }))
      setErrorMessage('Periksa kembali poster yang diunggah.')
      setDebugError(null)
      return
    }

    if (file && file.size > MAX_BANNER_SIZE_BYTES) {
      event.target.value = ''
      setBannerFile(null)
      setFieldErrors((currentErrors) => ({
        ...currentErrors,
        banner: `Ukuran poster maksimal ${MAX_BANNER_SIZE_MB}MB.`,
      }))
      setErrorMessage('Periksa kembali poster yang diunggah.')
      setDebugError(null)
      return
    }

    setErrorMessage('')
    setDebugError(null)
    setBannerFile(file || null)
  }

  const validateForm = (statusPublikasi) => {
    const errors = {}

    Object.entries(requiredFields).forEach(([fieldName, message]) => {
      if (!String(form[fieldName] || '').trim()) {
        errors[fieldName] = message
      }
    })

    if (form.kategori && !CATEGORY_OPTIONS.some((option) => option.value === form.kategori)) {
      errors.kategori = 'Kategori harus dipilih dari daftar yang tersedia.'
    }

    if (form.tingkatKegiatan && !LEVEL_OPTIONS.some((option) => option.value === form.tingkatKegiatan)) {
      errors.tingkatKegiatan = 'Tingkat kegiatan harus dipilih dari daftar yang tersedia.'
    }

    if (form.modeKegiatan && !MODE_OPTIONS.some((option) => option.value === form.modeKegiatan)) {
      errors.modeKegiatan = 'Mode kegiatan harus dipilih dari daftar yang tersedia.'
    }

    if (form.statusKegiatan && !['PILIHAN', 'WAJIB'].includes(form.statusKegiatan)) {
      errors.statusKegiatan = 'Status kegiatan harus Pilihan atau Wajib.'
    }

    if (form.poinTak !== '' && !isValidPointValue(form.poinTak)) {
      errors.poinTak = 'Poin TAK harus berupa angka 1 sampai 20.'
    }

    if (form.kuotaPeserta !== '' && !isValidOptionalQuota(form.kuotaPeserta)) {
      errors.kuotaPeserta = 'Kuota peserta harus berupa angka bulat minimal 1 jika diisi.'
    }

    if (form.tanggalMulai && !isValidDateValue(form.tanggalMulai)) {
      errors.tanggalMulai = 'Tanggal mulai kegiatan harus memakai format YYYY-MM-DD.'
    }

    if (form.tanggalSelesai && !isValidDateValue(form.tanggalSelesai)) {
      errors.tanggalSelesai = 'Tanggal selesai kegiatan harus memakai format YYYY-MM-DD.'
    }

    if (form.tanggalMulai && form.tanggalSelesai && isValidDateValue(form.tanggalMulai) && isValidDateValue(form.tanggalSelesai) && form.tanggalSelesai < form.tanggalMulai) {
      errors.tanggalSelesai = 'Tanggal selesai tidak boleh sebelum tanggal mulai.'
    }

    if (form.pendaftaranMulai && !isValidDateValue(form.pendaftaranMulai)) {
      errors.pendaftaranMulai = 'Tanggal pembukaan pendaftaran harus memakai format YYYY-MM-DD.'
    }

    if (form.pendaftaranSelesai && !isValidDateValue(form.pendaftaranSelesai)) {
      errors.pendaftaranSelesai = 'Tanggal penutupan pendaftaran harus memakai format YYYY-MM-DD.'
    }

    if (form.pendaftaranMulai && form.pendaftaranSelesai && isValidDateValue(form.pendaftaranMulai) && isValidDateValue(form.pendaftaranSelesai) && form.pendaftaranSelesai < form.pendaftaranMulai) {
      errors.pendaftaranSelesai = 'Penutupan pendaftaran tidak boleh sebelum pembukaan pendaftaran.'
    }

    if (form.tanggalMulai && form.pendaftaranSelesai && isValidDateValue(form.tanggalMulai) && isValidDateValue(form.pendaftaranSelesai) && form.pendaftaranSelesai > form.tanggalMulai) {
      errors.pendaftaranSelesai = 'Penutupan pendaftaran tidak boleh setelah tanggal mulai kegiatan.'
    }

    if (form.waktuMulai && !isValidTimeValue(form.waktuMulai)) {
      errors.waktuMulai = 'Waktu mulai kegiatan harus valid, misalnya 09:00.'
    }

    if (form.waktuSelesai && !isValidTimeValue(form.waktuSelesai)) {
      errors.waktuSelesai = 'Waktu selesai kegiatan harus valid, misalnya 17:00.'
    }

    if (form.tanggalMulai && form.tanggalSelesai && form.tanggalMulai === form.tanggalSelesai && form.waktuMulai && form.waktuSelesai && form.waktuSelesai <= form.waktuMulai) {
      errors.waktuSelesai = 'Waktu selesai harus setelah waktu mulai.'
    }

    if (!STATUS_OPTIONS.includes(statusPublikasi)) {
      errors.statusPublikasi = 'Status publikasi hanya boleh DRAFT atau AKTIF.'
    }

    if (bannerFile && !ALLOWED_BANNER_TYPES.includes(bannerFile.type)) {
      errors.banner = 'Poster harus berupa gambar JPG, PNG, atau WebP.'
    }

    if (bannerFile && bannerFile.size > MAX_BANNER_SIZE_BYTES) {
      errors.banner = `Ukuran poster maksimal ${MAX_BANNER_SIZE_MB}MB.`
    }

    return errors
  }

  const buildPayload = (statusPublikasi = 'DRAFT') => {
    const payload = {
      namaKegiatan: form.namaKegiatan,
      deskripsi: form.deskripsi,
      kategori: form.kategori,
      tingkatKegiatan: form.tingkatKegiatan,
      poinTak: Number(form.poinTak || 0),
      wajib: form.statusKegiatan === 'WAJIB',
      statusKegiatan: form.statusKegiatan,
      tanggalMulai: form.tanggalMulai,
      tanggalSelesai: form.tanggalSelesai,
      tanggal: form.tanggalMulai,
      waktuMulai: form.waktuMulai ? `${form.waktuMulai}:00` : '',
      waktuSelesai: form.waktuSelesai ? `${form.waktuSelesai}:00` : '',
      waktu: form.waktuMulai ? `${form.waktuMulai}:00` : '',
      modeKegiatan: form.modeKegiatan,
      lokasi: form.lokasi,
      kuotaPeserta: Number(form.kuotaPeserta || 0),
      pendaftaranMulai: form.pendaftaranMulai,
      pendaftaranSelesai: form.pendaftaranSelesai,
      batasPendaftaran: form.pendaftaranSelesai,
      statusPublikasi,
    }

    if (!bannerFile) {
      return payload
    }

    const formData = new FormData()

    Object.entries(payload).forEach(([key, value]) => {
      formData.append(key, String(value))
    })

    formData.append('banner', bannerFile)

    return formData
  }

  const submitKegiatan = async (statusPublikasi) => {
    setIsSubmitting(true)
    setErrorMessage('')
    setDebugError(null)
    setFieldErrors({})

    const validationErrors = validateForm(statusPublikasi)

    if (Object.keys(validationErrors).length > 0) {
      setIsSubmitting(false)
      setFieldErrors(validationErrors)
      setErrorMessage('Periksa kembali field yang masih kosong atau belum valid.')
      return
    }

    try {
      await updateKegiatan(id, buildPayload(statusPublikasi))
      const message = statusPublikasi === 'DRAFT' ? 'Draft kegiatan berhasil diperbarui.' : 'Kegiatan berhasil diperbarui.'
      sessionStorage.setItem(EO_TOAST_STORAGE_KEY, message)
      addStoredNotification({
        title: 'Kegiatan diperbarui',
        message: `${form.namaKegiatan} berhasil disimpan perubahannya.`,
        tone: 'blue',
        type: 'kegiatan-updated',
      })
      navigate('/event-organizer/dashboard')
    } catch (error) {
      setErrorMessage(error.message || 'Gagal memperbarui kegiatan.')
      setDebugError({
        method: error.method,
        url: error.url,
        status: error.status,
        statusText: error.statusText,
        responseBody: error.responseBody,
        hasToken: error.hasToken,
        tokenPreview: error.tokenPreview,
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    submitKegiatan('AKTIF')
  }

  return (
    <EOLayout title="Edit Kegiatan" organizerName={organizerName}>
      <div className="min-h-screen bg-[#F4F3FC] px-5 py-6 lg:px-10 lg:py-9">
        <form onSubmit={handleSubmit} className="mx-auto max-w-[1180px]" noValidate>
          <section className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <button
                type="button"
                onClick={() => navigate('/event-organizer/dashboard')}
                className="mb-4 inline-flex h-10 items-center gap-2 rounded-lg bg-white px-5 text-sm font-bold text-[#5368EA] shadow-[0_8px_20px_rgba(28,42,91,0.08)] transition hover:-translate-y-0.5 hover:bg-[#F7F8FF] hover:shadow-md"
              >
                <ArrowLeft className="h-4 w-4" strokeWidth={2.3} />
                Kembali
              </button>
            </div>
          </section>

          {isLockedByRegistrants ? (
            <div className="mb-5 flex items-start gap-3 rounded-xl border border-[#DDE5FF] bg-white px-4 py-3 text-[#0D329D] shadow-[0_8px_20px_rgba(28,42,91,0.05)]">
              <LockKeyhole className="mt-0.5 h-5 w-5" />
              <p className="text-sm font-bold leading-relaxed">
                Kegiatan ini sudah memiliki {registrantCount} pendaftar. Perubahan data tetap mengikuti aturan yang ada di form.
              </p>
            </div>
          ) : null}

          {isLoading ? <p className="rounded-xl bg-white p-8 text-center font-semibold text-[#747B8E]">Memuat data kegiatan...</p> : null}

          {!isLoading ? (
            <>
              <section className="rounded-[14px] bg-transparent p-6 lg:p-7">
                <SectionHeader number="1" title="Detail Kegiatan" />

                <div className="grid gap-6">
                  <div className="grid gap-6 lg:grid-cols-2">
                    <Field label="Nama Kegiatan" required error={fieldErrors.namaKegiatan}>
                      <input className={fieldClass('', Boolean(fieldErrors.namaKegiatan))} name="namaKegiatan" value={form.namaKegiatan} onChange={handleChange} placeholder="Masukkan nama kegiatan" required />
                    </Field>

                    <Field label="Kategori" required error={fieldErrors.kategori}>
                      <select className={fieldClass('appearance-none bg-[linear-gradient(45deg,transparent_50%,#747B8E_50%),linear-gradient(135deg,#747B8E_50%,transparent_50%)] bg-[length:7px_7px,7px_7px] bg-[position:calc(100%-22px)_20px,calc(100%-16px)_20px] bg-no-repeat', Boolean(fieldErrors.kategori))} name="kategori" value={form.kategori} onChange={handleChange} required>
                        <option value="" disabled>Pilih Kategori</option>
                        {CATEGORY_OPTIONS.map((option) => (
                          <option key={option.value} value={option.value}>{option.label}</option>
                        ))}
                      </select>
                    </Field>

                    <Field label="Tingkat Kegiatan" required error={fieldErrors.tingkatKegiatan}>
                      <select className={fieldClass('appearance-none bg-[linear-gradient(45deg,transparent_50%,#747B8E_50%),linear-gradient(135deg,#747B8E_50%,transparent_50%)] bg-[length:7px_7px,7px_7px] bg-[position:calc(100%-22px)_20px,calc(100%-16px)_20px] bg-no-repeat', Boolean(fieldErrors.tingkatKegiatan))} name="tingkatKegiatan" value={form.tingkatKegiatan} onChange={handleChange} required>
                        <option value="" disabled>Pilih Tingkat</option>
                        {LEVEL_OPTIONS.map((option) => (
                          <option key={option.value} value={option.value}>{option.label}</option>
                        ))}
                      </select>
                    </Field>

                    <Field label="Poin TAK" required error={fieldErrors.poinTak}>
                      <div className="relative">
                        <Ticket className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5368EA]" strokeWidth={2.2} />
                        <input className={fieldClass('pl-11', Boolean(fieldErrors.poinTak))} name="poinTak" value={form.poinTak} onChange={handleChange} type="number" min="1" max="20" step="1" list="tak-point-options" placeholder="1 - 20" required />
                        <datalist id="tak-point-options">
                          {POINT_OPTIONS.map((point) => (
                            <option key={point} value={point} />
                          ))}
                        </datalist>
                      </div>
                    </Field>

                    <Field label="Status" required error={fieldErrors.statusKegiatan}>
                      <select className={fieldClass('appearance-none bg-[linear-gradient(45deg,transparent_50%,#747B8E_50%),linear-gradient(135deg,#747B8E_50%,transparent_50%)] bg-[length:7px_7px,7px_7px] bg-[position:calc(100%-22px)_20px,calc(100%-16px)_20px] bg-no-repeat', Boolean(fieldErrors.statusKegiatan))} name="statusKegiatan" value={form.statusKegiatan} onChange={handleChange} required>
                        <option value="PILIHAN">Pilihan</option>
                        <option value="WAJIB">Wajib</option>
                      </select>
                    </Field>
                  </div>

                  <Field label="Deskripsi" required error={fieldErrors.deskripsi}>
                    <textarea
                      className={fieldClass('min-h-[104px] resize-none py-3', Boolean(fieldErrors.deskripsi))}
                      name="deskripsi"
                      value={form.deskripsi}
                      onChange={handleChange}
                      placeholder="Jelaskan detail kegiatan, manfaat, dan ketentuan peserta..."
                      required
                    />
                  </Field>
                </div>
              </section>

              <section className="mt-6 rounded-[14px] bg-transparent p-6 lg:p-7">
                <SectionHeader number="2" title="Jadwal & Pendaftaran" />

                <div className="grid gap-6 lg:grid-cols-3">
                  <Field label="Tanggal Mulai" required error={fieldErrors.tanggalMulai}>
                    <div className="relative">
                      <CalendarDays className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5368EA]" />
                      <input className={fieldClass('pl-11', Boolean(fieldErrors.tanggalMulai))} name="tanggalMulai" value={form.tanggalMulai} onChange={handleChange} type="date" required />
                    </div>
                  </Field>
                  <Field label="Tanggal Selesai" required error={fieldErrors.tanggalSelesai}>
                    <div className="relative">
                      <CalendarDays className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5368EA]" />
                      <input className={fieldClass('pl-11', Boolean(fieldErrors.tanggalSelesai))} name="tanggalSelesai" value={form.tanggalSelesai} onChange={handleChange} type="date" min={form.tanggalMulai || undefined} required />
                    </div>
                  </Field>
                  <Field label="Mode Kegiatan" required error={fieldErrors.modeKegiatan}>
                    <select className={fieldClass('appearance-none bg-[linear-gradient(45deg,transparent_50%,#747B8E_50%),linear-gradient(135deg,#747B8E_50%,transparent_50%)] bg-[length:7px_7px,7px_7px] bg-[position:calc(100%-22px)_20px,calc(100%-16px)_20px] bg-no-repeat', Boolean(fieldErrors.modeKegiatan))} name="modeKegiatan" value={form.modeKegiatan} onChange={handleChange} required>
                      <option value="" disabled>Pilih Mode</option>
                      {MODE_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>{option.label}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Waktu Mulai" required error={fieldErrors.waktuMulai}>
                    <div className="relative">
                      <Clock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5368EA]" />
                      <input className={fieldClass('pl-11', Boolean(fieldErrors.waktuMulai))} name="waktuMulai" value={form.waktuMulai} onChange={handleChange} type="time" required />
                    </div>
                  </Field>
                  <Field label="Waktu Selesai" required error={fieldErrors.waktuSelesai}>
                    <div className="relative">
                      <Clock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5368EA]" />
                      <input className={fieldClass('pl-11', Boolean(fieldErrors.waktuSelesai))} name="waktuSelesai" value={form.waktuSelesai} onChange={handleChange} type="time" required />
                    </div>
                  </Field>
                  <Field label="Kuota Peserta" error={fieldErrors.kuotaPeserta}>
                    <input className={fieldClass('', Boolean(fieldErrors.kuotaPeserta))} name="kuotaPeserta" value={form.kuotaPeserta} onChange={handleChange} type="number" min="1" step="1" placeholder="Jumlah peserta" required />
                  </Field>
                  <Field label="Pendaftaran Dibuka" required error={fieldErrors.pendaftaranMulai}>
                    <input className={fieldClass('', Boolean(fieldErrors.pendaftaranMulai))} name="pendaftaranMulai" value={form.pendaftaranMulai} onChange={handleChange} type="date" max={form.tanggalMulai || undefined} required />
                  </Field>

                  <Field label="Pendaftaran Ditutup" required error={fieldErrors.pendaftaranSelesai}>
                    <input className={fieldClass('', Boolean(fieldErrors.pendaftaranSelesai))} name="pendaftaranSelesai" value={form.pendaftaranSelesai} onChange={handleChange} type="date" min={form.pendaftaranMulai || undefined} max={form.tanggalMulai || undefined} required />
                  </Field>
                  <Field label="Unggah Poster" className="row-span-2 self-start" error={fieldErrors.banner}>
                    <label className={`flex min-h-[152px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-[12px] border-2 border-dashed px-5 text-center transition hover:border-[#5368EA] hover:bg-[#F4F6FF] ${fieldErrors.banner ? 'border-[#DC1717] bg-[#FFF7F7]' : 'border-[#C7CCE0] bg-[#F7F8FF]'}`}>
                      {currentBannerUrl && !bannerFile ? (
                        <img src={currentBannerUrl} alt="Poster saat ini" className="mb-2 h-20 w-full max-w-[180px] rounded-lg object-cover" />
                      ) : (
                        <CloudUpload className="h-6 w-6 text-[#5368EA]" strokeWidth={2.35} />
                      )}
                      <span className="mt-2 text-[10px] font-semibold text-[#555B68]">
                        {bannerFile ? bannerFile.name : 'Klik atau tarik file di sini untuk mengunggah poster'}
                      </span>
                      <span className="mt-1 text-[9px] font-medium text-[#747B8E]">Disarankan 1080 x 1350px (rasio 4:5). Format: JPG, PNG (Maks. {MAX_BANNER_SIZE_MB}MB)</span>
                      <input type="file" name="banner" accept="image/png,image/jpeg,image/jpg,image/webp" className="sr-only" onChange={handleBannerChange} />
                    </label>
                  </Field>
                  <Field label="Lokasi" required className="lg:col-span-2" error={fieldErrors.lokasi}>
                    <div className="relative">
                      <MapPin className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5368EA]" />
                      <input className={fieldClass('pl-11', Boolean(fieldErrors.lokasi))} name="lokasi" value={form.lokasi} onChange={handleChange} placeholder="Ruang kelas / Tautan Zoom" required />
                    </div>
                  </Field>
                </div>
              </section>

              {errorMessage ? (
                <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">
                  <p>{errorMessage}</p>
                  {debugError ? (
                    <pre className="mt-3 max-h-56 overflow-auto rounded-lg bg-white/80 p-3 text-xs font-semibold text-red-700">
{JSON.stringify(debugError, null, 2)}
                    </pre>
                  ) : null}
                </div>
              ) : null}

              <div className="sticky bottom-0 mt-6 flex flex-col gap-3 rounded-[8px] bg-white/95 p-4 shadow-[0_-10px_32px_rgba(28,42,91,0.07)] backdrop-blur md:flex-row md:items-center md:justify-between">
                <button
                  type="button"
                  onClick={() => navigate('/event-organizer/dashboard')}
                  className="inline-flex h-12 min-w-[148px] items-center justify-center gap-2 rounded-xl bg-[#F6F7FC] px-6 text-sm font-bold text-[#4E5363] transition hover:bg-[#EEF1FA]"
                >
                  <X className="h-4 w-4" />
                  Batal
                </button>
                <div className="flex flex-col gap-3 md:flex-row md:justify-end">
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => submitKegiatan('DRAFT')}
                    className="inline-flex h-12 min-w-[170px] items-center justify-center gap-2 rounded-xl bg-[#EEF3FF] px-6 text-sm font-bold text-[#0D329D] transition hover:bg-[#DDE5FF]"
                  >
                    <Save className="h-4 w-4" />
                    {isSubmitting ? 'Menyimpan...' : 'Simpan Draft'}
                  </button>
                  <button
                    type="submit"
                    className="inline-flex h-12 min-w-[170px] items-center justify-center rounded-xl bg-[#5368EA] px-7 text-sm font-bold text-white shadow-[0_14px_28px_rgba(83,104,234,0.25)] transition hover:bg-[#0D329D] disabled:cursor-not-allowed disabled:opacity-70"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? 'Menyimpan...' : 'Simpan Perubahan'}
                  </button>
                </div>
              </div>
            </>
          ) : null}
        </form>
      </div>
    </EOLayout>
  )
}

export default EditKegiatanPage
