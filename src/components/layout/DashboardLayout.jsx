import { useState } from 'react'
import Sidebar from './Sidebar'
import Topbar from './Topbar'

function DashboardLayout({
  title,
  children,
  menuItems,
  homePath,
  brandSubtitle,
  searchPlaceholder,
  hideTopbar = false,
  mainClassName = 'px-5 py-6 lg:px-8',
}) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)

  return (
    <div className="min-h-screen bg-white font-sans text-textDark">
      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        menuItems={menuItems}
        homePath={homePath}
        brandSubtitle={brandSubtitle}
      />
      <div className="min-h-screen lg:pl-[246px]">
        {!hideTopbar ? (
          <Topbar
            title={title}
            onMenuClick={() => setIsSidebarOpen(true)}
            searchPlaceholder={searchPlaceholder}
          />
        ) : null}
        <main className={mainClassName}>{children}</main>
      </div>
    </div>
  )
}

export default DashboardLayout
