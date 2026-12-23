import { lazy, Suspense } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ErrorBoundary } from './components/ErrorBoundary'
import { SplashScreen } from './components/SplashScreen'
import { ToastProvider } from './components/ui/ToastProvider'
import { ForgotPasswordPage } from './features/auth/ForgotPasswordPage'
import { LoginPage } from './features/auth/LoginPage'
import { RegisterPage } from './features/auth/RegisterPage'
import { UpdatePasswordPage } from './features/auth/UpdatePasswordPage'
import { AuthProvider } from './lib/auth/AuthProvider'
import { queryClient } from './lib/queryClient'
import { SettingsProvider } from './lib/settings/SettingsProvider'

// Code-splitting: el código de la app con sesión se descarga aparte, para que
// la pantalla de entrada abra lo más rápido posible.
const ProtectedLayout = lazy(() => import('./routes/ProtectedLayout').then((m) => ({ default: m.ProtectedLayout })))
const DashboardPage = lazy(() =>
  import('./features/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage })),
)
const AccountsPage = lazy(() => import('./features/accounts/AccountsPage').then((m) => ({ default: m.AccountsPage })))
const MovementsPage = lazy(() =>
  import('./features/movements/MovementsPage').then((m) => ({ default: m.MovementsPage })),
)
const BudgetsPage = lazy(() => import('./features/budgets/BudgetsPage').then((m) => ({ default: m.BudgetsPage })))
const GoalsPage = lazy(() => import('./features/goals/GoalsPage').then((m) => ({ default: m.GoalsPage })))
const GoalDetailPage = lazy(() =>
  import('./features/goals/GoalDetailPage').then((m) => ({ default: m.GoalDetailPage })),
)
const SubscriptionsPage = lazy(() =>
  import('./features/subscriptions/SubscriptionsPage').then((m) => ({ default: m.SubscriptionsPage })),
)
const DebtsPage = lazy(() => import('./features/debts/DebtsPage').then((m) => ({ default: m.DebtsPage })))
const CalendarPage = lazy(() => import('./features/payments/CalendarPage').then((m) => ({ default: m.CalendarPage })))
const StatisticsPage = lazy(() =>
  import('./features/statistics/StatisticsPage').then((m) => ({ default: m.StatisticsPage })),
)
const CategoriesPage = lazy(() =>
  import('./features/categories/CategoriesPage').then((m) => ({ default: m.CategoriesPage })),
)
const SettingsPage = lazy(() => import('./features/settings/SettingsPage').then((m) => ({ default: m.SettingsPage })))
const ColorsPage = lazy(() => import('./features/settings/ColorsPage').then((m) => ({ default: m.ColorsPage })))
const WalletPage = lazy(() => import('./features/wallet/WalletPage').then((m) => ({ default: m.WalletPage })))
const ExportPage = lazy(() => import('./features/exports/ExportPage').then((m) => ({ default: m.ExportPage })))
const ImportPage = lazy(() => import('./features/imports/ImportPage').then((m) => ({ default: m.ImportPage })))
const MorePage = lazy(() => import('./features/more/MorePage').then((m) => ({ default: m.MorePage })))

function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <AuthProvider>
            <SettingsProvider>
              <ToastProvider>
                <Suspense fallback={<SplashScreen />}>
                  <Routes>
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/registro" element={<RegisterPage />} />
                    <Route path="/recuperar-contrasena" element={<ForgotPasswordPage />} />
                    <Route path="/actualizar-contrasena" element={<UpdatePasswordPage />} />

                    {/* Estas rutas comparten el menú y el chequeo de sesión. */}
                    <Route element={<ProtectedLayout />}>
                      <Route path="/" element={<DashboardPage />} />
                      <Route path="/movimientos" element={<MovementsPage />} />
                      <Route path="/cuentas" element={<AccountsPage />} />
                      <Route path="/presupuestos" element={<BudgetsPage />} />
                      <Route path="/ahorros" element={<GoalsPage />} />
                      <Route path="/ahorros/:goalId" element={<GoalDetailPage />} />
                      <Route path="/suscripciones" element={<SubscriptionsPage />} />
                      <Route path="/deudas" element={<DebtsPage />} />
                      <Route path="/calendario" element={<CalendarPage />} />
                      <Route path="/estadisticas" element={<StatisticsPage />} />
                      <Route path="/categorias" element={<CategoriesPage />} />
                      <Route path="/configuracion" element={<SettingsPage />} />
                      <Route path="/configuracion/colores" element={<ColorsPage />} />
                      <Route path="/configuracion/apple-pay" element={<WalletPage />} />
                      <Route path="/exportar" element={<ExportPage />} />
                      <Route path="/importar" element={<ImportPage />} />
                      <Route path="/mas" element={<MorePage />} />
                    </Route>

                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </Suspense>
              </ToastProvider>
            </SettingsProvider>
          </AuthProvider>
        </BrowserRouter>
      </QueryClientProvider>
    </ErrorBoundary>
  )
}

export default App
