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
import { DynamicLogo } from '../common/DynamicLogo'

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

  // Calcular próximas chamadas baseadas em atividades reais
  const proximasChamadas = atividadesDoUsuario
    .filter((atividade: any) => atividade.tipo === 'Participação')
    .slice(0, 5)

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
      value: chamadas.length,
      icon: <CheckSquare className="h-6 w-6 text-green-600" />,
      description: 'Presenças registradas',
      show: true
    },
    {
      title: 'Taxa de Presença',
      value: '85%',
      icon: <TrendingUp className="h-6 w-6 text-blue-600" />,
      description: 'Média geral',
      show: true
    }
  ]

  const visibleStats = stats.filter(stat => stat.show)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <DynamicLogo size="md" />
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            Bem-vindo ao Sistema
          </h1>
          <p className="text-muted-foreground">
            Olá, {user.name}! {' '}
            <Badge variant={user.role === 'ADM' ? 'default' : 'secondary'}>
              {user.role}
            </Badge>
          </p>
        </div>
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

      {/* Quick Actions */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ClipboardText className="h-5 w-5" />
              Atividades Recentes
            </CardTitle>
          </CardHeader>
          <CardContent>
            {atividadesDoUsuario.length > 0 ? (
              <div className="space-y-2">
                {atividadesDoUsuario.slice(0, 3).map((atividade: any, index: number) => (
                  <div key={index} className="flex justify-between items-center p-2 rounded-lg bg-muted">
                    <div>
                      <p className="font-medium">{atividade.nome}</p>
                      <p className="text-sm text-muted-foreground">
                        {atividade.turmaNome} - Etapa {atividade.etapa}
                      </p>
                    </div>
                    <Badge variant="outline">{atividade.tipo}</Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground text-center py-4">
                Nenhuma atividade cadastrada
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckSquare className="h-5 w-5" />
              Atividades de Participação
            </CardTitle>
          </CardHeader>
          <CardContent>
            {proximasChamadas.length > 0 ? (
              <div className="space-y-2">
                {proximasChamadas.map((atividade: any, index: number) => (
                  <div key={index} className="flex justify-between items-center p-2 rounded-lg bg-muted">
                    <div>
                      <p className="font-medium">{atividade.nome}</p>
                      <p className="text-sm text-muted-foreground">
                        {atividade.turmaNome} - Etapa {atividade.etapa}
                      </p>
                    </div>
                    <Badge>{atividade.pontosMaximos} pts</Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground text-center py-4">
                Nenhuma atividade de participação cadastrada
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Role-specific content */}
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