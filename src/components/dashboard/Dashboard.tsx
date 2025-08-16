import { useKV } from '@github/spark/hooks'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { 
  Users, 
  GraduationCap, 
  Student, 
  ClipboardText, 
  CheckSquare,
  TrendingUp
} from '@phosphor-icons/react'
import { User } from '../../App'

interface DashboardProps {
  user: User
}

export function Dashboard({ user }: DashboardProps) {
  const [turmas] = useKV('turmas', [])
  const [professores] = useKV('professores', [])
  const [alunos] = useKV('alunos', [])
  const [atividades] = useKV('atividades', [])
  const [chamadas] = useKV('chamadas', [])

  // Filtrar atividades do usuário
  const atividadesDoUsuario = user.role === 'ADM' 
    ? atividades 
    : atividades.filter((atividade: any) => 
        user.turmasVinculadas?.includes(atividade.turmaId)
      )

  // Filtrar registros de presença por usuário 
  const registrosDoUsuario = user.role === 'ADM' 
    ? chamadas 
    : chamadas.filter((registro: any) => {
        // Verificar se o registro pertence a uma atividade das turmas do professor
        const atividade = atividades.find((at: any) => at.id === registro.atividadeId)
        return atividade && user.turmasVinculadas?.includes(atividade.turmaId)
      })

  // Contar sessões de chamada únicas (agrupadas por atividade + data)
  const contarSessoesChamada = () => {
    const sessoesUnicas = new Set()
    registrosDoUsuario.forEach((registro: any) => {
      sessoesUnicas.add(`${registro.atividadeId}-${registro.data}`)
    })
    return sessoesUnicas.size
  }

  // Calcular taxa de presença baseada nos registros do usuário
  const calcularTaxaPresenca = () => {
    if (registrosDoUsuario.length === 0) return '0%'
    
    const totalPresencas = registrosDoUsuario.filter((registro: any) => registro.presente).length
    const totalRegistros = registrosDoUsuario.length
    
    if (totalRegistros === 0) return '0%'
    return Math.round((totalPresencas / totalRegistros) * 100) + '%'
  }

  const stats = [
    {
      title: 'Total de Turmas',
      value: turmas.length,
      icon: <Users className="h-6 w-6 text-primary" />,
      description: 'Turmas cadastradas',
      show: user.role === 'ADM'
    },
    {
      title: 'Professores',
      value: professores.length,
      icon: <GraduationCap className="h-6 w-6 text-accent" />,
      description: 'Professores ativos',
      show: user.role === 'ADM'
    },
    {
      title: 'Alunos',
      value: alunos.length,
      icon: <Student className="h-6 w-6 text-secondary" />,
      description: 'Alunos matriculados',
      show: true
    },
    {
      title: 'Atividades',
      value: atividadesDoUsuario.length,
      icon: <ClipboardText className="h-6 w-6 text-muted-foreground" />,
      description: user.role === 'ADM' ? 'Total de atividades' : 'Suas atividades',
      show: true
    },
    {
      title: 'Chamadas Lançadas',
      value: contarSessoesChamada(),
      icon: <CheckSquare className="h-6 w-6 text-green-600" />,
      description: user.role === 'ADM' ? 'Total de sessões de chamada' : 'Suas sessões lançadas',
      show: true
    },
    {
      title: 'Taxa de Presença',
      value: calcularTaxaPresenca(),
      icon: <TrendingUp className="h-6 w-6 text-blue-600" />,
      description: registrosDoUsuario.length > 0 ? 'Média das suas chamadas' : 'Nenhuma chamada lançada',
      show: true
    }
  ]

  const visibleStats = stats.filter(stat => stat.show)

  return (
    <div className="space-y-6">
      {/* Header (sem logo e sem título “CSA Chamada”) */}
      <div>
        <h1 className="text-3xl font-bold text-foreground">
          Bem-vindo, {user.name}!{' '}
          <Badge className="align-middle" variant={user.role === 'ADM' ? 'default' : 'secondary'}>
            {user.role}
          </Badge>
        </h1>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {visibleStats.map((stat, index) => (
          <Card key={index}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {stat.title}
              </CardTitle>
              {stat.icon}
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <p className="text-xs text-muted-foreground">
                {stat.description}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Conteúdo específico de Professor */}
      {user.role === 'PROFESSOR' && user.turmasVinculadas && user.turmasVinculadas.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Suas Turmas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-2 md:grid-cols-2">
              {user.turmasVinculadas.map((turmaId, index) => {
                const turma = turmas.find((t: any) => t.id === turmaId)
                const alunosDaTurma = alunos.filter((a: any) => a.turmaId === turmaId)
                return (
                  <div key={index} className="p-3 rounded-lg bg-muted">
                    <p className="font-medium">{turma?.nome || `Turma ${turmaId}`}</p>
                    <p className="text-sm text-muted-foreground">
                      {alunosDaTurma.length} alunos
                    </p>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
