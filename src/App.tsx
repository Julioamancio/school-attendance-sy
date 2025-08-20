import { useState } from 'react'
import { useKV } from '@github/spark/hooks'
import { LoginPage } from './components/auth/LoginPage'
import { Dashboard } from './components/dashboard/Dashboard'
import { Sidebar } from './components/layout/Sidebar'
import { TurmasPage } from './components/turmas/TurmasPage'
import { ProfessoresPage } from './components/professores/ProfessoresPage'
import { AlunosPage } from './components/alunos/AlunosPage'
import { AtividadesPage } from './components/atividades/AtividadesPage'
import { ChamadaPage } from './components/chamada/ChamadaPage'
import { ResultadosPage } from './components/resultados/ResultadosPage'
import { AnalyticsPage } from './components/analytics/AnalyticsPage'
import { ConfiguracoesPage } from './components/configuracoes/ConfiguracoesPage'
import { DataDiagnostics } from './components/debug/DataDiagnostics'
import { ErrorBoundary } from './components/common/ErrorBoundary'
import { DataMigration } from './components/common/DataMigration'
import { Toaster } from 'sonner'

export type UserRole = 'ADM' | 'PROFESSOR'

export interface User {
  id: string
  name: string
  email: string
  role: UserRole
  turmasVinculadas?: string[]
}

export type Page = 'dashboard' | 'turmas' | 'professores' | 'alunos' | 'atividades' | 'chamada' | 'resultados' | 'analytics' | 'configuracoes' | 'debug'

// CSA Chamada Application - All components created and exports resolved
function App() {
  const [currentUser, setCurrentUser] = useKV<User | null>('current_user', null)
  const [currentPage, setCurrentPage] = useState<Page>('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(false)

  if (!currentUser) {
    return (
      <ErrorBoundary>
        <LoginPage onLogin={setCurrentUser} />
        <Toaster position="top-right" />
      </ErrorBoundary>
    )
  }

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard user={currentUser} onPageChange={setCurrentPage} />
      case 'turmas':
        return <TurmasPage user={currentUser} />
      case 'professores':
        return <ProfessoresPage user={currentUser} />
      case 'alunos':
        return <AlunosPage user={currentUser} />
      case 'atividades':
        return <AtividadesPage user={currentUser} />
      case 'chamada':
        return <ChamadaPage user={currentUser} />
      case 'resultados':
        return <ResultadosPage user={currentUser} />
      case 'analytics':
        return <AnalyticsPage user={currentUser} />
      case 'configuracoes':
        return <ConfiguracoesPage user={currentUser} />
      case 'debug':
        return <DataDiagnostics />
      default:
        return <Dashboard user={currentUser} />
    }
  }

  return (
    <ErrorBoundary>
      <DataMigration />
      <div className="flex h-screen bg-background">
        <Sidebar
          user={currentUser}
          currentPage={currentPage}
          onPageChange={setCurrentPage}
          isOpen={sidebarOpen}
          onToggle={() => setSidebarOpen(!sidebarOpen)}
          onLogout={() => setCurrentUser(null)}
        />
        
        <div className="flex-1 flex flex-col overflow-hidden lg:ml-64">
          <header className="lg:hidden flex items-center justify-between p-4 bg-card border-b">
            <h1 className="text-xl font-semibold text-foreground">CSA Chamada</h1>
            <button
              onClick={() => setSidebarOpen(true)}
              className="p-2 rounded-md hover:bg-muted"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </header>
          
          <main className="flex-1 overflow-auto p-4 lg:p-6">
            <ErrorBoundary>
              {renderPage()}
            </ErrorBoundary>
          </main>
        </div>
        
        <Toaster position="top-right" />
      </div>
    </ErrorBoundary>
  )
}

export default App