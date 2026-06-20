import { Award, ClipboardCheck, Compass, History, LogOut, Menu, UserRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { getProfilePhotoUrl, getStoredUser, PROFILE_UPDATED_EVENT } from '../../../utils/userProfile'

const menuItems = [
  { label: 'Kegiatan', path: '/event-organizer/dashboard', icon: Compass },
  { label: 'Pendaftaran', path: '/event-organizer/pendaftaran', icon: ClipboardCheck },
  { label: 'Riwayat', path: '/event-organizer/riwayat', icon: History },
  { label: 'Sertifikat', path: '/event-organizer/sertifikat', icon: Award },
  { label: 'Settings', path: '/event-organizer/profil', icon: UserRound },
]

function EOLayout({ title, organizerName, children, lockViewport = false }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [profilePhotoUrl, setProfilePhotoUrl] = useState(() => getProfilePhotoUrl(getStoredUser()))
  const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = useState(false)

  useEffect(() => {
    const syncProfilePhoto = () => setProfilePhotoUrl(getProfilePhotoUrl(getStoredUser()))

    window.addEventListener(PROFILE_UPDATED_EVENT, syncProfilePhoto)
    window.addEventListener('storage', syncProfilePhoto)

    return () => {
      window.removeEventListener(PROFILE_UPDATED_EVENT, syncProfilePhoto)
      window.removeEventListener('storage', syncProfilePhoto)
    }
  }, [])

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('accessToken')
    localStorage.removeItem('user')
    navigate('/login')
  }

  return (
    <div className={`${lockViewport ? 'h-screen overflow-hidden' : 'min-h-screen'} bg-white font-sans text-[#161A27]`}>
      <div className={`${lockViewport ? 'h-screen overflow-hidden' : 'min-h-screen overflow-hidden'} bg-white`}>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[246px] flex-col bg-white text-[#959BAD] lg:flex">
        <div className="px-10 pb-12 pt-12">
          <p className="text-[21px] font-bold leading-tight text-[#202433]">Tak Hunter</p>
          <p className="mt-1 text-[13px] font-semibold text-[#9BA2B5]">Event Organizer</p>
        </div>

        <nav className="space-y-3 px-0">
          {menuItems.map((item) => {
            const isActive = location.pathname === item.path || (item.path === '/event-organizer/dashboard' && location.pathname.startsWith('/event-organizer/kegiatan'))

            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={`flex h-[58px] items-center gap-4 border-r-[5px] px-10 text-[15px] font-bold transition ${
                  isActive ? 'border-[#0D329D] bg-[#F0F2FF] text-[#0D329D]' : 'border-transparent text-[#A3A9B8] hover:bg-[#F8F9FF] hover:text-[#0D329D]'
                }`}
              >
                <item.icon className="h-[21px] w-[21px]" strokeWidth={2.25} />
                <span>{item.label}</span>
              </NavLink>
            )
          })}
        </nav>

        <button
          type="button"
          onClick={() => setIsLogoutConfirmOpen(true)}
          className="mx-8 mb-10 mt-auto flex h-12 items-center gap-4 rounded-2xl px-4 text-[15px] font-bold text-[#A3A9B8] transition hover:bg-[#F8F9FF] hover:text-[#0D329D]"
        >
          <LogOut className="h-5 w-5" strokeWidth={2.25} />
          <span>Keluar</span>
        </button>
      </aside>

      <div className={`${lockViewport ? 'h-screen overflow-hidden' : 'min-h-screen'} lg:pl-[246px]`}>
        <header className="sticky top-0 z-20 flex h-[72px] items-center justify-between border-b border-[#DDE1EF] bg-white px-5 lg:hidden">
          <div className="flex min-w-0 items-center gap-3">
            <button
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#CED3E5] bg-[#F8F8FF] text-[#161A27] transition hover:bg-[#EEF1FA] lg:hidden"
              type="button"
              aria-label="Buka menu"
            >
              <Menu className="h-5 w-5" strokeWidth={2.2} />
            </button>
            <h1 className="truncate text-[18px] font-extrabold text-[#161A27] sm:text-[20px]">{title}</h1>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden max-w-[180px] truncate text-right text-sm font-bold text-[#273044] xl:block">
              {organizerName}
            </div>
            <button className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-[#CED3E5] bg-[#EEF1FA] text-[#161A27]" type="button" onClick={() => navigate('/event-organizer/profil')} aria-label="Buka profil">
              {profilePhotoUrl ? (
                <img src={profilePhotoUrl} alt="Foto profil" className="h-full w-full object-cover" />
              ) : (
                <UserRound className="h-5 w-5" strokeWidth={2.1} />
              )}
            </button>
          </div>
        </header>

        <main className={`${lockViewport ? 'h-full overflow-hidden' : 'min-h-screen'} px-5 py-6 lg:px-0 lg:py-0`}>{children}</main>
      </div>
      </div>

      {isLogoutConfirmOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#171B29]/40 px-4 py-8">
          <div className="w-full max-w-sm rounded-[10px] bg-white p-6 text-center shadow-[0_24px_64px_rgba(23,27,41,0.25)]">
            <h3 className="text-center text-lg font-bold text-[#202433]">Keluar dari akun?</h3>
            <p className="mt-2 text-center text-sm font-semibold leading-relaxed text-[#7A8298]">
              Kamu perlu login lagi untuk mengakses akun ini.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => setIsLogoutConfirmOpen(false)}
                className="h-10 rounded-[8px] bg-[#F2F4FA] px-5 text-center text-sm font-bold text-[#596174] transition hover:bg-[#E8ECF7]"
              >
                Tidak
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="h-10 rounded-[8px] bg-[#5368EA] px-5 text-center text-sm font-bold text-white transition hover:bg-[#0D329D]"
              >
                Ya, Keluar
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

export default EOLayout
