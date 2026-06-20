import { Bookmark, Compass, History, LogOut, UserRound, X } from 'lucide-react'
import { useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'

const defaultMenuItems = [
  { label: 'Kegiatan', path: '/kegiatan', icon: Compass },
  { label: 'Bookmark', path: '/bookmark', icon: Bookmark },
  { label: 'Riwayat', path: '/riwayat', icon: History },
  { label: 'Profil', path: '/profil', icon: UserRound },
]

function Sidebar({
  isOpen = false,
  onClose,
  menuItems = defaultMenuItems,
  homePath = '/dashboard',
  brandSubtitle = 'Sistem Informasi Kegiatan',
}) {
  const location = useLocation()
  const navigate = useNavigate()
  const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = useState(false)

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('accessToken')
    localStorage.removeItem('user')
    onClose?.()
    navigate('/login')
  }

  return (
    <>
      <div
        className={`fixed inset-0 z-30 bg-slate-950/45 backdrop-blur-sm transition-opacity lg:hidden ${
          isOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={onClose}
      />

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[246px] flex-col bg-white text-[#959BAD] shadow-2xl transition-transform duration-300 lg:z-30 lg:translate-x-0 lg:shadow-none ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-start justify-between px-10 pb-12 pt-12">
          <NavLink to={homePath} onClick={onClose}>
            <p className="text-[21px] font-bold leading-tight text-[#202433]">Tak Hunter</p>
            <p className="mt-1 text-[13px] font-semibold text-[#9BA2B5]">{brandSubtitle}</p>
          </NavLink>
          <button
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F4F3FC] text-[#596174] transition hover:bg-[#EEF1FF] lg:hidden"
            type="button"
            onClick={onClose}
            aria-label="Tutup menu"
          >
            <X className="h-5 w-5" strokeWidth={2.2} />
          </button>
        </div>

        <nav className="space-y-3 px-0">
          {menuItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={onClose}
              className={({ isActive }) => {
                const active =
                  isActive ||
                  (location.pathname === '/dashboard' && item.path === '/kegiatan') ||
                  (location.pathname === homePath && item.path === homePath)

                return `flex h-[58px] items-center gap-4 border-r-[5px] px-10 text-[15px] font-bold transition ${
                  active
                    ? 'border-[#0D329D] bg-[#F0F2FF] text-[#0D329D]'
                    : 'border-transparent text-[#A3A9B8] hover:bg-[#F8F9FF] hover:text-[#0D329D]'
                }`
              }}
            >
              <item.icon className="h-[19px] w-[19px]" strokeWidth={2.1} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <button
          type="button"
          onClick={() => setIsLogoutConfirmOpen(true)}
          className="mx-8 mb-10 mt-auto flex h-12 items-center gap-4 rounded-2xl px-4 text-[15px] font-bold text-[#A3A9B8] transition hover:bg-[#F8F9FF] hover:text-[#0D329D]"
        >
          <LogOut className="h-5 w-5" strokeWidth={2.1} />
          <span>Keluar</span>
        </button>
      </aside>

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
    </>
  )
}

export default Sidebar
