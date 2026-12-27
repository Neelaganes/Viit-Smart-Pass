import ThemeToggle from '../components/ThemeToggle.jsx'

export default function AuthLayout({ children }) {
  return (
    <div className="relative flex min-h-screen items-center justify-center bg-canvas px-4 py-12">
      <div className="fixed right-4 top-4 z-20 sm:right-6 sm:top-6">
        <ThemeToggle />
      </div>
      <div className="dashboard-card w-full max-w-md p-6 sm:p-8">{children}</div>
    </div>
  )
}
