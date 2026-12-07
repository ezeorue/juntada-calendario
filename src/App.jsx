import { AuthProvider, useAuth } from './contexts/AuthContext'
import { ToastProvider } from './contexts/ToastContext'
import { CalendarProvider } from './contexts/CalendarContext'
import { ErrorBoundary } from './components/ui/ErrorBoundary'
import { isSupabaseConfigured } from './services/supabaseClient'
import { LoginPage } from './pages/LoginPage'
import { DashboardPage } from './pages/DashboardPage'
import { SetupPage } from './pages/SetupPage'
import { ConnectionErrorPage } from './pages/ConnectionErrorPage'
import { SplashScreen } from './components/ui/SplashScreen'

function AppContent() {
  const { session, profile, loading, error, retry, logout } = useAuth()

  if (!isSupabaseConfigured) return <SetupPage />

  if (loading) {
    return <SplashScreen message={session ? 'Cargando tu perfil…' : 'Preparando tu calendario…'} />
  }

  if (error && session) {
    return <ConnectionErrorPage error={error} onRetry={retry} onLogout={logout} />
  }

  if (session && !profile) {
    return (
      <ConnectionErrorPage
        error={{ message: 'No pudimos cargar tu perfil.', code: 'profile_missing' }}
        onRetry={retry}
        onLogout={logout}
      />
    )
  }

  if (!session) return <LoginPage />

  return (
    <CalendarProvider>
      <DashboardPage />
    </CalendarProvider>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <ToastProvider>
          <AppContent />
        </ToastProvider>
      </AuthProvider>
    </ErrorBoundary>
  )
}
