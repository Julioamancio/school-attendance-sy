import { useKV } from '@github/spark/hooks'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { 
  Users, 
  GraduationCap, 
  Student, 
  ClipboardText, 
  CheckSquare,
  TrendingUp,
  ArrowRight
} from '@phosphor-icons/react'
import { User } from '../../App'
import { useEffect, useState } from 'react'

interface DashboardProps {
  user: User
  onPageChange?: (page: 'analytics') => void
}

interface Turma {
  id: string
  nome: string
  ano: string
  periodo: 'Manhã' | 'Tarde' | 'Noite'
  professorId?: string
  professorNome?: string
  totalAlunos: number
}

interface Aluno {
  id: string
  nome: string
  email: string
  turmaId: string
  turmaNome: string
  dataNascimento: string
  responsavel: string
  telefoneResponsavel: string
}

interface Atividade {
  id: string
  nome: string
  descricao: string
  turmaId: string
  turmaNome: string
  tipo: 'Comum' | 'Participação'
  valorTotal: number
  etapa: number
  quantidadeAulas: number
  diaSemana: string
  dataInicial: string
  dataFinal: string
  professorId: string
  professorNome: string
  createdAt: string
}

interface Professor {
  id: string
  nome: string
  email: string
  disciplina: string
  turmasVinculadas: string[]
  telefone: string
  createdAt: string
}

interface Chamada {
  id: string
  atividadeId: string
  turmaId: string
  data: string
  presencas: Record<string, boolean>
  pontosAtribuidos: Record<string, number>
  etapa: number
  tipo: 'normal' | 'lote' | '80%'
  createdAt: string
  createdBy: string
}

export function Dashboard({ user, onPageChange }: DashboardProps) {
  const [turmas] = useKV<Turma[]>('turmas', [])
  const [alunos] = useKV<Aluno[]>('alunos', [])
  const [atividades] = useKV<Atividade[]>('atividades', [])
  const [professores] = useKV<Professor[]>('professores', [])
  const [chamadas] = useKV<Chamada[]>('chamadas', [])

  const [stats, setStats] = useState({
    totalTurmas: 0,
    totalAlunos: 0,
    totalAtividades: 0,
    totalChamadas: 0,
    turmasUsuario: 0,
    atividadesUsuario: 0,
    chamadasUsuario: 0
  })

  useEffect(() => {
    const calculateStats = () => {
      const newStats = {
        totalTurmas: turmas.length,
        totalAlunos: alunos.length,
        totalAtividades: atividades.length,
        totalChamadas: chamadas.length,
        turmasUsuario: 0,
        atividadesUsuario: 0,
        chamadasUsuario: 0
      }

      if (user.role === 'PROFESSOR') {
        const turmasVinculadas = user.turmasVinculadas || []
        newStats.turmasUsuario = turmasVinculadas.length
        newStats.atividadesUsuario = atividades.filter(a => a.professorId === user.id).length
        newStats.chamadasUsuario = chamadas.filter(c => c.createdBy === user.id).length
      } else {
        newStats.turmasUsuario = newStats.totalTurmas
        newStats.atividadesUsuario = newStats.totalAtividades
        newStats.chamadasUsuario = newStats.totalChamadas
      }

      setStats(newStats)
    }

    calculateStats()
  }, [turmas, alunos, atividades, chamadas, user])

  const getRecentActivities = () => {
    return atividades
      .filter(a => user.role === 'ADM' || a.professorId === user.id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5)
  }

  const getRecentChamadas = () => {
    return chamadas
      .filter(c => user.role === 'ADM' || c.createdBy === user.id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5)
  }

  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleDateString('pt-BR')
    } catch {
      return dateString
    }
  }

  const recentActivities = getRecentActivities()
  const recentChamadas = getRecentChamadas()

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground">
            Bem-vindo(a), {user.name}! Visão geral do sistema CSA Chamada.
          </p>
        </div>
        <Badge variant="outline" className="text-sm">
          {user.role === 'ADM' ? 'Administrador' : 'Professor'}
        </Badge>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              {user.role === 'ADM' ? 'Total de Turmas' : 'Minhas Turmas'}
            </CardTitle>
            <GraduationCap className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.turmasUsuario}</div>
            {user.role === 'ADM' && (
              <p className="text-xs text-muted-foreground">
                {stats.totalTurmas} turmas no total
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Alunos</CardTitle>
            <Student className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalAlunos}</div>
            <p className="text-xs text-muted-foreground">
              Alunos cadastrados
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              {user.role === 'ADM' ? 'Total de Atividades' : 'Minhas Atividades'}
            </CardTitle>
            <ClipboardText className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.atividadesUsuario}</div>
            <p className="text-xs text-muted-foreground">
              Atividades cadastradas
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Chamadas Realizadas</CardTitle>
            <CheckSquare className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.chamadasUsuario}</div>
            <p className="text-xs text-muted-foreground">
              Chamadas lançadas
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activities and Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Activities */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ClipboardText className="w-5 h-5" />
              Atividades Recentes
            </CardTitle>
          </CardHeader>
          <CardContent>
            {recentActivities.length > 0 ? (
              <div className="space-y-3">
                {recentActivities.map((atividade) => (
                  <div
                    key={atividade.id}
                    className="flex items-center justify-between p-3 border rounded-lg"
                  >
                    <div className="flex-1">
                      <p className="font-medium text-sm">{atividade.nome}</p>
                      <p className="text-xs text-muted-foreground">
                        {atividade.turmaNome} • Etapa {atividade.etapa}
                      </p>
                    </div>
                    <Badge variant={atividade.tipo === 'Participação' ? 'default' : 'secondary'}>
                      {atividade.tipo}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-4 text-muted-foreground">
                <ClipboardText className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">Nenhuma atividade encontrada</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Chamadas */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckSquare className="w-5 h-5" />
              Chamadas Recentes
            </CardTitle>
          </CardHeader>
          <CardContent>
            {recentChamadas.length > 0 ? (
              <div className="space-y-3">
                {recentChamadas.map((chamada) => {
                  const atividade = atividades.find(a => a.id === chamada.atividadeId)
                  const turma = turmas.find(t => t.id === chamada.turmaId)
                  const totalPresentes = Object.values(chamada.presencas).filter(Boolean).length
                  const totalAlunos = Object.keys(chamada.presencas).length
                  
                  return (
                    <div
                      key={chamada.id}
                      className="flex items-center justify-between p-3 border rounded-lg"
                    >
                      <div className="flex-1">
                        <p className="font-medium text-sm">
                          {atividade?.nome || 'Atividade não encontrada'}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {turma?.nome} • {formatDate(chamada.data)}
                        </p>
                      </div>
                      <div className="text-right">
                        <Badge variant="outline">
                          {totalPresentes}/{totalAlunos}
                        </Badge>
                        <p className="text-xs text-muted-foreground mt-1">
                          {chamada.tipo}
                        </p>
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="text-center py-4 text-muted-foreground">
                <CheckSquare className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">Nenhuma chamada encontrada</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5" />
            Ações Rápidas
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Button
              variant="outline"
              className="h-auto p-4 justify-start"
              onClick={() => onPageChange?.('analytics')}
            >
              <div className="flex items-center w-full">
                <TrendingUp className="w-5 h-5 mr-3" />
                <div className="text-left">
                  <p className="font-medium">Ver Relatórios</p>
                  <p className="text-xs text-muted-foreground">
                    Análises e estatísticas
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 ml-auto" />
              </div>
            </Button>
            
            <Button
              variant="outline"
              className="h-auto p-4 justify-start"
              onClick={() => window.location.reload()}
            >
              <div className="flex items-center w-full">
                <CheckSquare className="w-5 h-5 mr-3" />
                <div className="text-left">
                  <p className="font-medium">Nova Chamada</p>
                  <p className="text-xs text-muted-foreground">
                    Lançar presença
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 ml-auto" />
              </div>
            </Button>

            {user.role === 'ADM' && (
              <Button
                variant="outline"
                className="h-auto p-4 justify-start"
              >
                <div className="flex items-center w-full">
                  <Users className="w-5 h-5 mr-3" />
                  <div className="text-left">
                    <p className="font-medium">Gerenciar</p>
                    <p className="text-xs text-muted-foreground">
                      Turmas e usuários
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 ml-auto" />
                </div>
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}