import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import DashboardSidebar from '../components/DashboardSidebar.jsx'
import PortalHeader from '../components/PortalHeader.jsx'
import { useAuth } from '../contexts/AuthContext.jsx'

export default function DashboardLayout({ section }) {
  const { user, signOut } = useAuth()
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const location = useLocation()

  useEffect(() => {
    setIsMenuOpen(false)
  }, [location.pathname])

  return (
    <div className="min-h-screen overflow-x-clip bg-canvas">
      <PortalHeader
        isMenuOpen={isMenuOpen}
        onSignOut={signOut}
        onToggleMenu={() => setIsMenuOpen((prev) => !prev)}
        section={section}
        user={user}
      />
      <div className="flex min-h-[calc(100vh-4.125rem)] flex-col lg:flex-row">
        <DashboardSidebar
          isOpen={isMenuOpen}
          onClose={() => setIsMenuOpen(false)}
          role={user?.role}
          user={user}
        />
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-10 lg:py-8">
          <div className="mx-auto max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
