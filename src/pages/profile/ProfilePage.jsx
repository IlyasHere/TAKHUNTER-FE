import { AlertTriangle, Camera, CheckCircle2, Eye, EyeOff, LockKeyhole, Mail, Pencil, Save, ShieldCheck, Trash2, Upload, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import DashboardLayout from '../../components/layout/DashboardLayout'
import { updateProfile } from '../../services/profileService'
import EOLayout from '../event-organizer/components/EOLayout'
import { buildAssetUrl, getStoredUser, notifyProfileUpdated } from '../../utils/userProfile'
import { addStoredNotification } from '../../utils/notificationStore'

const tabs = [
  { id: 'profile', label: 'Edit Profile' },
  { id: 'password', label: 'Password' },
  { id: 'privacy', label: 'Data Privacy' },
]

const deleteReasons = [
  'Akun tidak lagi digunakan',
  'Ingin membuat akun baru',
  'Masalah keamanan akun',
  'Data atau informasi kurang sesuai',
  'Lainnya',
]

const getRoleLabel = (role) => {
  if (role === 'EVENT_ORGANIZER') return 'Event Organizer'
  if (role === 'MAHASISWA') return 'Mahasiswa'
  return role || 'User'
}

function ProfileContent({ role = 'MAHASISWA' }) {
  const storedUser = useMemo(() => getStoredUser(), [])
  const [activeTab, setActiveTab] = useState('profile')
  const [currentUser, setCurrentUser] = useState(storedUser)
  const [form, setForm] = useState({
    name: storedUser?.name || '',
    email: storedUser?.email || '',
    phone: storedUser?.phone || storedUser?.nomorWhatsApp || '',
    organization: storedUser?.organization || storedUser?.namaOrganisasi || '',
    city: storedUser?.city || '',
    address: storedUser?.address || '',
  })
  const [photoFile, setPhotoFile] = useState(null)
  const [photoPreview, setPhotoPreview] = useState(buildAssetUrl(storedUser?.profilePhotoPath || storedUser?.profilePhotoUrl || ''))
  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [emailForm, setEmailForm] = useState({ password: '', oldEmail: storedUser?.email || '', newEmail: '' })
  const [deleteForm, setDeleteForm] = useState({ password: '', reason: deleteReasons[0], description: '' })
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [showPasswords, setShowPasswords] = useState(false)

  useEffect(() => {
    if (!photoFile) return undefined

    const objectUrl = URL.createObjectURL(photoFile)
    setPhotoPreview(objectUrl)

    return () => URL.revokeObjectURL(objectUrl)
  }, [photoFile])

  const roleLabel = getRoleLabel(currentUser?.role || role)
  const initials = (form.name || roleLabel)
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')

  const clearMessages = () => {
    setStatusMessage('')
    setErrorMessage('')
  }

  const handleFormChange = (event) => {
    const { name, value } = event.target
    setForm((currentForm) => ({ ...currentForm, [name]: value }))
    clearMessages()
  }

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0]
    clearMessages()

    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setErrorMessage('Foto profil wajib JPG, PNG, atau WebP.')
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setErrorMessage('Ukuran foto profil maksimal 2 MB.')
      return
    }

    setIsEditing(true)
    setPhotoFile(file)
  }

  const resetProfileForm = () => {
    const latestUser = getStoredUser()
    setCurrentUser(latestUser)
    setForm({
      name: latestUser?.name || '',
      email: latestUser?.email || '',
      phone: latestUser?.phone || latestUser?.nomorWhatsApp || '',
      organization: latestUser?.organization || latestUser?.namaOrganisasi || '',
      city: latestUser?.city || '',
      address: latestUser?.address || '',
    })
    setPhotoFile(null)
    setPhotoPreview(buildAssetUrl(latestUser?.profilePhotoPath || latestUser?.profilePhotoUrl || ''))
    clearMessages()
  }

  const handleSaveProfile = async (event) => {
    event.preventDefault()
    clearMessages()

    if (!form.name.trim() || !form.email.trim()) {
      setErrorMessage('Nama dan email wajib diisi.')
      return
    }

    try {
      setIsSaving(true)
      const data = await updateProfile({
        name: form.name.trim(),
        email: form.email.trim(),
        profilePhoto: photoFile,
      })

      if (data?.token) localStorage.setItem('token', data.token)
      if (data?.user) {
        localStorage.setItem('user', JSON.stringify(data.user))
        setCurrentUser(data.user)
        setPhotoPreview(buildAssetUrl(data.user.profilePhotoPath || data.user.profilePhotoUrl || ''))
        notifyProfileUpdated()
      }

      setPhotoFile(null)
      setIsEditing(false)
      setStatusMessage('Profil berhasil diperbarui.')
      if (role === 'EVENT_ORGANIZER') {
        addStoredNotification({
          title: 'Profil diperbarui',
          message: 'Perubahan profil Event Organizer berhasil disimpan.',
          tone: 'blue',
          type: 'profile-updated',
        })
      }
    } catch (error) {
      setErrorMessage(error.message || 'Gagal memperbarui profil.')
    } finally {
      setIsSaving(false)
    }
  }

  const handlePasswordSubmit = (event) => {
    event.preventDefault()
    clearMessages()

    if (!passwordForm.currentPassword || !passwordForm.newPassword || !passwordForm.confirmPassword) {
      setErrorMessage('Password lama, password baru, dan konfirmasi password wajib diisi.')
      return
    }
    if (passwordForm.newPassword.length < 8) {
      setErrorMessage('Password baru minimal 8 karakter.')
      return
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setErrorMessage('Konfirmasi password baru belum sama.')
      return
    }

    setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
    setStatusMessage('Validasi password sudah siap. Sambungkan ke API ganti password untuk menyimpan perubahan.')
  }

  const handleChangeEmail = async (event) => {
    event.preventDefault()
    clearMessages()

    if (!emailForm.password || !emailForm.oldEmail || !emailForm.newEmail) {
      setErrorMessage('Password, email lama, dan email baru wajib diisi.')
      return
    }
    if (emailForm.oldEmail !== currentUser?.email) {
      setErrorMessage('Email lama tidak sesuai dengan email akun saat ini.')
      return
    }

    try {
      setIsSaving(true)
      const data = await updateProfile({
        name: form.name.trim() || currentUser?.name || '',
        email: emailForm.newEmail.trim(),
        profilePhoto: null,
      })

      if (data?.token) localStorage.setItem('token', data.token)
      if (data?.user) {
        localStorage.setItem('user', JSON.stringify(data.user))
        setCurrentUser(data.user)
        setForm((currentForm) => ({ ...currentForm, email: data.user.email || emailForm.newEmail.trim() }))
        notifyProfileUpdated()
      } else {
        setForm((currentForm) => ({ ...currentForm, email: emailForm.newEmail.trim() }))
      }

      setEmailForm({ password: '', oldEmail: emailForm.newEmail.trim(), newEmail: '' })
      setStatusMessage('Email berhasil diperbarui.')
      if (role === 'EVENT_ORGANIZER') {
        addStoredNotification({
          title: 'Email diperbarui',
          message: `Email akun berhasil diganti ke ${emailForm.newEmail.trim()}.`,
          tone: 'green',
          type: 'email-updated',
        })
      }
    } catch (error) {
      setErrorMessage(error.message || 'Gagal mengganti email.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDeleteNext = (event) => {
    event.preventDefault()
    clearMessages()

    if (!deleteForm.password) {
      setErrorMessage('Masukkan password untuk melanjutkan penghapusan akun.')
      return
    }
    if (deleteForm.reason === 'Lainnya' && !deleteForm.description.trim()) {
      setErrorMessage('Tuliskan alasan lainnya terlebih dahulu.')
      return
    }

    setShowDeleteConfirm(true)
  }

  const handleConfirmDelete = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('accessToken')
    localStorage.removeItem('user')
    window.location.href = '/login'
  }

  const inputType = showPasswords ? 'text' : 'password'
  const containerClass = 'w-full'

  return (
    <div className="min-h-screen bg-[#F4F3FC] px-5 py-6 lg:px-10 lg:py-9">
      <div className={containerClass}>
        <div className="mb-6 pt-2">
          <h1 className="text-[21px] font-bold leading-tight text-[#202433]">Settings</h1>
          <p className="mt-1 text-[13px] font-semibold text-[#9BA2B5]">Kelola profil, password, dan privasi akun.</p>
        </div>

        <div className="mb-6 flex flex-wrap gap-4">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id)
                clearMessages()
              }}
              className={`h-11 rounded-[12px] px-6 text-sm font-bold transition ${
                activeTab === tab.id
                  ? 'bg-[#5368EA] text-white shadow-[0_12px_28px_rgba(83,104,234,0.28)]'
                  : 'bg-transparent text-[#202433] hover:bg-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {statusMessage ? <Message tone="success" text={statusMessage} /> : null}
        {errorMessage ? <Message tone="error" text={errorMessage} /> : null}

        {activeTab === 'profile' ? (
          <form onSubmit={handleSaveProfile} className="rounded-[10px] bg-white p-6 shadow-[0_16px_42px_rgba(31,37,64,0.06)] lg:p-8">
            <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                <div className="relative flex h-28 w-28 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-[#C9D0E4] bg-[#F8F9FE] text-[#A5ABBA]">
                  {photoPreview ? (
                    <img src={photoPreview} alt={form.name || 'Foto profil'} className="h-full w-full rounded-full object-cover" />
                  ) : (
                    <span className="text-[38px] font-bold">{initials || 'U'}</span>
                  )}
                  {isEditing ? (
                    <label className="absolute -right-1 top-2 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#5368EA] text-white shadow-[0_10px_20px_rgba(83,104,234,0.25)]">
                      <Camera className="h-4 w-4" strokeWidth={2.5} />
                      <input type="file" accept="image/png,image/jpeg,image/jpg,image/webp" className="sr-only" onChange={handlePhotoChange} />
                    </label>
                  ) : null}
                </div>

                <div>
                  <h2 className="text-[22px] font-bold text-[#202433]">{form.name || roleLabel}</h2>
                  <p className="mt-1 text-sm font-semibold text-[#9BA2B5]">{form.email || '-'}</p>
                  <div className="mt-3 flex items-center gap-2 text-xs font-bold text-[#596174]">
                    <ShieldCheck className="h-4 w-4 text-[#5368EA]" strokeWidth={2.3} />
                    {roleLabel}
                  </div>
                </div>
              </div>

              <div className="flex gap-3">
                {isEditing ? (
                  <>
                    <button type="button" onClick={() => { resetProfileForm(); setIsEditing(false) }} className="inline-flex h-11 items-center justify-center gap-2 rounded-[8px] bg-[#F2F4FA] px-5 text-sm font-bold text-[#596174]">
                      <X className="h-4 w-4" strokeWidth={2.5} />
                      Batal
                    </button>
                    <button type="submit" disabled={isSaving} className="inline-flex h-11 items-center justify-center gap-2 rounded-[8px] bg-[#5368EA] px-5 text-sm font-bold text-white shadow-[0_12px_28px_rgba(83,104,234,0.24)] disabled:opacity-60">
                      <Save className="h-4 w-4" strokeWidth={2.5} />
                      {isSaving ? 'Menyimpan...' : 'Save Changes'}
                    </button>
                  </>
                ) : (
                  <button type="button" onClick={() => setIsEditing(true)} className="inline-flex h-11 items-center justify-center gap-2 rounded-[8px] bg-[#5368EA] px-5 text-sm font-bold text-white shadow-[0_12px_28px_rgba(83,104,234,0.24)]">
                    <Pencil className="h-4 w-4" strokeWidth={2.5} />
                    Edit Profile
                  </button>
                )}
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <SettingsField label="Nama Lengkap" name="name" value={form.name} onChange={handleFormChange} readOnly={!isEditing} />
              <SettingsField label="Email Address" name="email" type="email" value={form.email} onChange={handleFormChange} readOnly={!isEditing} />
              <SettingsField label="Phone Number" name="phone" value={form.phone} onChange={handleFormChange} readOnly={!isEditing} />
              <SettingsField label="Organisasi" name="organization" value={form.organization} onChange={handleFormChange} readOnly={!isEditing} />
              <SettingsField label="City" name="city" value={form.city} onChange={handleFormChange} readOnly={!isEditing} />
              <SettingsField label="Address" name="address" value={form.address} onChange={handleFormChange} readOnly={!isEditing} />
            </div>

            {isEditing ? (
              <label className="mt-6 inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-[8px] bg-[#F0F3FF] px-4 text-xs font-bold text-[#5368EA]">
                <Upload className="h-4 w-4" strokeWidth={2.4} />
                Upload Foto
                <input type="file" accept="image/png,image/jpeg,image/jpg,image/webp" className="sr-only" onChange={handlePhotoChange} />
              </label>
            ) : null}
          </form>
        ) : null}

        {activeTab === 'password' ? (
          <form onSubmit={handlePasswordSubmit} className="rounded-[10px] bg-white p-6 shadow-[0_16px_42px_rgba(31,37,64,0.06)] lg:p-8">
            <PanelHeader icon={LockKeyhole} title="Ganti Password" description="Masukkan password lama, lalu buat password baru untuk akun kamu." />
            <div className="mb-5 flex justify-end">
              <button type="button" onClick={() => setShowPasswords((value) => !value)} className="inline-flex items-center gap-2 text-xs font-bold text-[#5368EA]">
                {showPasswords ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                {showPasswords ? 'Sembunyikan' : 'Tampilkan'} password
              </button>
            </div>
            <div className="grid gap-6">
              <SettingsField label="Password Lama" type={inputType} value={passwordForm.currentPassword} onChange={(event) => setPasswordForm((formValue) => ({ ...formValue, currentPassword: event.target.value }))} />
              <SettingsField label="Password Baru" type={inputType} value={passwordForm.newPassword} onChange={(event) => setPasswordForm((formValue) => ({ ...formValue, newPassword: event.target.value }))} />
              <SettingsField label="Konfirmasi Password Baru" type={inputType} value={passwordForm.confirmPassword} onChange={(event) => setPasswordForm((formValue) => ({ ...formValue, confirmPassword: event.target.value }))} />
            </div>
            <div className="mt-8 flex justify-end">
              <button type="submit" className="h-11 rounded-[8px] bg-[#5368EA] px-7 text-sm font-bold text-white shadow-[0_12px_28px_rgba(83,104,234,0.24)]">Save Password</button>
            </div>
          </form>
        ) : null}

        {activeTab === 'privacy' ? (
          <div className="space-y-6">
            <form onSubmit={handleChangeEmail} className="rounded-[10px] bg-white p-6 shadow-[0_16px_42px_rgba(31,37,64,0.06)] lg:p-8">
              <PanelHeader icon={Mail} title="Ganti Email" description="Untuk keamanan, masukkan password, email lama, dan email baru." />
              <div className="grid gap-6 lg:grid-cols-2">
                <SettingsField label="Password" type="password" value={emailForm.password} onChange={(event) => setEmailForm((formValue) => ({ ...formValue, password: event.target.value }))} />
                <SettingsField label="Email Lama" type="email" value={emailForm.oldEmail} onChange={(event) => setEmailForm((formValue) => ({ ...formValue, oldEmail: event.target.value }))} />
                <div className="lg:col-span-2">
                  <SettingsField label="Email Baru" type="email" value={emailForm.newEmail} onChange={(event) => setEmailForm((formValue) => ({ ...formValue, newEmail: event.target.value }))} />
                </div>
              </div>
              <div className="mt-8 flex justify-end">
                <button type="submit" disabled={isSaving} className="h-11 rounded-[8px] bg-[#5368EA] px-7 text-sm font-bold text-white shadow-[0_12px_28px_rgba(83,104,234,0.24)] disabled:opacity-60">Save Email</button>
              </div>
            </form>

            <form onSubmit={handleDeleteNext} className="rounded-[10px] border border-[#FFD6D6] bg-white p-6 shadow-[0_16px_42px_rgba(31,37,64,0.06)] lg:p-8">
              <PanelHeader icon={Trash2} title="Hapus Akun" description="Tindakan ini membutuhkan konfirmasi lanjutan sebelum akun dikeluarkan dari perangkat." danger />
              <div className="grid gap-6 lg:grid-cols-2">
                <SettingsField label="Password" type="password" value={deleteForm.password} onChange={(event) => setDeleteForm((formValue) => ({ ...formValue, password: event.target.value }))} />
                <label className="block">
                  <span className="mb-2 block text-sm font-bold text-[#202433]">Alasan Menghapus Akun</span>
                  <select value={deleteForm.reason} onChange={(event) => setDeleteForm((formValue) => ({ ...formValue, reason: event.target.value }))} className="h-12 w-full rounded-[8px] border border-[#D7DCEB] bg-white px-4 text-sm font-semibold text-[#596174] outline-none focus:border-[#5368EA]">
                    {deleteReasons.map((reason) => <option key={reason}>{reason}</option>)}
                  </select>
                </label>
                {deleteForm.reason === 'Lainnya' ? (
                  <label className="block lg:col-span-2">
                    <span className="mb-2 block text-sm font-bold text-[#202433]">Deskripsi Alasan</span>
                    <textarea value={deleteForm.description} onChange={(event) => setDeleteForm((formValue) => ({ ...formValue, description: event.target.value }))} rows={4} className="w-full resize-none rounded-[8px] border border-[#D7DCEB] bg-white px-4 py-3 text-sm font-semibold text-[#596174] outline-none focus:border-[#5368EA]" placeholder="Tuliskan alasan lainnya..." />
                  </label>
                ) : null}
              </div>
              <div className="mt-8 flex justify-end">
                <button type="submit" className="h-11 rounded-[8px] bg-[#C91616] px-7 text-sm font-bold text-white shadow-[0_12px_28px_rgba(201,22,22,0.18)]">Lanjutkan</button>
              </div>
            </form>
          </div>
        ) : null}
      </div>

      {showDeleteConfirm ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#171B29]/40 px-4 py-8">
          <div className="w-full max-w-lg rounded-[10px] bg-white p-6 shadow-[0_24px_64px_rgba(23,27,41,0.25)]">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#FFE5E5] text-[#C91616]">
              <AlertTriangle className="h-6 w-6" strokeWidth={2.5} />
            </div>
            <h3 className="text-xl font-bold text-[#202433]">Apakah kamu yakin ingin menghapus akun?</h3>
            <p className="mt-3 text-sm font-semibold leading-relaxed text-[#596174]">
              Jika akun dihapus, kamu akan keluar dari aplikasi, perlu daftar ulang untuk memakai akun baru, dan data profil yang tersimpan di perangkat akan dihapus. Data kegiatan atau pendaftaran yang sudah tersinkron ke server perlu ditangani oleh backend sesuai kebijakan sistem.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={() => setShowDeleteConfirm(false)} className="h-11 rounded-[8px] bg-[#F2F4FA] px-5 text-sm font-bold text-[#596174]">Batal</button>
              <button type="button" onClick={handleConfirmDelete} className="h-11 rounded-[8px] bg-[#C91616] px-5 text-sm font-bold text-white">Hapus Akun</button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

function SettingsField({ label, readOnly = false, ...props }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-bold text-[#202433]">{label}</span>
      <input
        {...props}
        readOnly={readOnly}
        className={`h-12 w-full rounded-[8px] border px-4 text-sm font-semibold outline-none transition ${
          readOnly
            ? 'border-[#E4E7F0] bg-[#F7F8FE] text-[#9BA2B5]'
            : 'border-[#D7DCEB] bg-white text-[#596174] focus:border-[#5368EA]'
        }`}
      />
    </label>
  )
}

function PanelHeader({ icon: Icon, title, description, danger = false }) {
  return (
    <div className="mb-7 flex items-start gap-4">
      <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[8px] ${danger ? 'bg-[#FFE5E5] text-[#C91616]' : 'bg-[#F0F3FF] text-[#5368EA]'}`}>
        <Icon className="h-5 w-5" strokeWidth={2.4} />
      </div>
      <div>
        <h2 className="text-[17px] font-semibold text-[#202433]">{title}</h2>
        <p className="mt-1 text-sm font-medium text-[#9BA2B5]">{description}</p>
      </div>
    </div>
  )
}

function Message({ tone, text }) {
  const className = tone === 'success'
    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
    : 'border-red-200 bg-red-50 text-red-600'

  return (
    <div className={`mb-5 flex items-center gap-3 rounded-[8px] border px-4 py-3 text-sm font-bold ${className}`}>
      {tone === 'success' ? <CheckCircle2 className="h-5 w-5" strokeWidth={2.4} /> : <AlertTriangle className="h-5 w-5" strokeWidth={2.4} />}
      {text}
    </div>
  )
}

function ProfilePage({ role = 'MAHASISWA' }) {
  const storedUser = getStoredUser()

  if (role === 'EVENT_ORGANIZER') {
    return (
      <EOLayout title="Settings" organizerName={storedUser?.name || 'Event Organizer'}>
        <ProfileContent role={role} />
      </EOLayout>
    )
  }

  return (
    <DashboardLayout hideTopbar mainClassName="min-h-screen bg-[#F4F3FC] p-0">
      <ProfileContent role={role} />
    </DashboardLayout>
  )
}

export default ProfilePage
