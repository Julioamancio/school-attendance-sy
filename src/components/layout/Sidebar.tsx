import { useKV } from '@github/spark/hooks'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent } from '@/components/ui/sheet'
import { Badge } from '@/components/ui/badge'
import { 
  House, 
  Users, 
  GraduationCap, 
  Student,
  ClipboardText, 
  CheckSquare, 
  ChartBar,
  Gear,
  SignOut,
  X
} from '@phosphor-icons/react'
import { User, Page } from '../../App'

interface SidebarProps {
  user: User
  currentPage: Page
  onPageChange: (page: Page) => void
  isOpen: boolean
  onToggle: () => void
  onLogout: () => void
}

interface NavItem {
  id: Page
  label: string
  icon: React.ReactNode
  roles: ('ADM' | 'PROFESSOR')[]
}

const navItems: NavItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: <House size={20} />,
    roles: ['ADM', 'PROFESSOR']
  },
  {
    id: 'turmas',
    label: 'Turmas',
    icon: <Users size={20} />,
    roles: ['ADM']
  },
  {
    id: 'professores',
    label: 'Professores',
    icon: <GraduationCap size={20} />,
    roles: ['ADM']
  },
  {
    id: 'alunos',
    label: 'Alunos',
    icon: <Student size={20} />,
    roles: ['ADM']
  },
  {
    id: 'atividades',
    label: 'Atividades',
    icon: <ClipboardText size={20} />,
    roles: ['ADM', 'PROFESSOR']
  },
  {
    id: 'chamada',
    label: 'Chamada',
    icon: <CheckSquare size={20} />,
    roles: ['ADM', 'PROFESSOR']
  },
  {
    id: 'resultados',
    label: 'Resultados',
    icon: <ChartBar size={20} />,
    roles: ['ADM', 'PROFESSOR']
  },
  {
    id: 'configuracoes',
    label: 'Configurações',
    icon: <Gear size={20} />,
    roles: ['ADM']
  }
]

export function Sidebar({ user, currentPage, onPageChange, isOpen, onToggle, onLogout }: SidebarProps) {
  const [logoUrl] = useKV('logo_url', 'https://via.placeholder.com/40x40/4F46E5/FFFFFF?text=CSA')

  const filteredNavItems = navItems.filter(item => 
    item.roles.includes(user.role)
  )

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-card border-r">
      {/* Header */}
      <div className="flex items-center gap-3 p-4 border-b">
        <img 
          src={logoUrl} 
          alt="Logo CSA" 
          className="h-10 w-10 object-contain rounded-lg"
        />
        <div className="flex-1">
          <h1 className="text-lg font-bold text-foreground">CSA Chamada</h1>
          <p className="text-xs text-muted-foreground">Sistema de Presença</p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="lg:hidden"
          onClick={onToggle}
        >
          <X size={16} />
        </Button>
      </div>

      {/* User Info */}
      <div className="p-4 border-b">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center">
            <span className="text-xs font-medium text-primary-foreground">
              {user.name.charAt(0).toUpperCase()}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-foreground truncate">{user.name}</p>
            <div className="flex items-center gap-2">
              <Badge variant={user.role === 'ADM' ? 'default' : 'secondary'} className="text-xs">
                {user.role}
              </Badge>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1">
        {filteredNavItems.map((item) => (
          <Button
            key={item.id}
            variant={currentPage === item.id ? 'default' : 'ghost'}
            className="w-full justify-start gap-3"
            onClick={() => {
              onPageChange(item.id)
              if (window.innerWidth < 1024) {
                onToggle()
              }
            }}
          >
            {item.icon}
            {item.label}
          </Button>
        ))}
      </nav>

      {/* Logout */}
      <div className="p-4 border-t">
        <Button
          variant="ghost"
          className="w-full justify-start gap-3 text-destructive hover:text-destructive hover:bg-destructive/10"
          onClick={onLogout}
        >
          <SignOut size={20} />
          Sair
        </Button>
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop Sidebar */}
      <div className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:z-50">
        <SidebarContent />
      </div>

      {/* Mobile Sidebar */}
      <Sheet open={isOpen} onOpenChange={onToggle}>
        <SheetContent side="left" className="p-0 w-64">
          <SidebarContent />
        </SheetContent>
      </Sheet>
    </>
  )
}