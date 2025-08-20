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
  ArrowRight,
  ChartBar
} from '@phosphor-icons/react'
import { User } from '../../App'
import { useEffect, useState } from 'react'

interface DashboardProps {
  user: User
  onPageChange?: (page: 'analytics' | 'turmas' | 'professores' | 'alunos' | 'atividades' | 'chamada' | 'resultados' | 'configuracoes') => void
}

interface Turma {
  id: string
  nome: string
  etapa: number
  turno: 'matutino' | 'vespertino' | 'noturno'
  totalAlunos: number
}

interface Aluno {
  id: string
  nome: string
  turmaId: string
}

interface Atividade {
  id: string
  nome: string
  tipo: 'comum' | 'participacao'
  pontosTotais: number
  etapa: number
  turmaId: string
  quantidadeAulas?: number
  diaSemana?: string
  dataInicio?: string
  dataFim?: string
}

interface Professor {
  id: string
  nome: string
  email: string
  turmasVinculadas: string[]
}

interface RegistroChamada {
  id: string
  alunoId: string
  atividadeId: string
  turmaId: string
  data: string
  presente: boolean
  pontosGanhos: number
  etapa: number
}

export function Dashboard({ user, onPageChange }: DashboardProps) {
  const [turmas] = useKV<Turma[]>('turmas', [])
  const [alunos] = useKV<Aluno[]>('alunos', [])
  const [atividades] = useKV<Atividade[]>('atividades', [])
  const [professores] = useKV<Professor[]>('professores', [])
  const [registrosChamada] = useKV<RegistroChamada[]>('registros_chamada', [])

  // Filtrar dados baseado no papel do usuário
  const turmasDisponiveis = user.role === 'ADM' 
    ? turmas 
    : turmas.filter(t => user.turmasVinculadas?.includes(t.id))

  const alunosDisponiveis = alunos.filter(a => 
    turmasDisponiveis.some(t => t.id === a.turmaId)
  )

  const atividadesDisponiveis = atividades.filter(a => 
    turmasDisponiveis.some(t => t.id === a.turmaId)
  )

  const chamadasDisponiveis = registrosChamada.filter(r => 
    turmasDisponiveis.some(t => t.id === r.turmaId)
  )

  // Estatísticas principais
  const totalTurmas = turmasDisponiveis.length
  const totalAlunos = alunosDisponiveis.length
  const totalAtividades = atividadesDisponiveis.length
  const totalChamadas = chamadasDisponiveis.length

  // Estatísticas de presença
  const presencasHoje = chamadasDisponiveis.filter(r => {
    const hoje = new Date().toISOString().split('T')[0]
    return r.data === hoje && r.presente
  }).length

  const totalPontosDistribuidos = chamadasDisponiveis.reduce((total, registro) => {
    return total + registro.pontosGanhos
  }, 0)

  // Atividades recentes (últimas 5)
  const atividadesRecentes = atividadesDisponiveis
    .slice(-5)
    .reverse()

  // Estatísticas por etapa
  const estatisticasPorEtapa = [1, 2, 3].map(etapa => {
    const turmasEtapa = turmasDisponiveis.filter(t => t.etapa === etapa)
    const alunosEtapa = alunosDisponiveis.filter(a => 
      turmasEtapa.some(t => t.id === a.turmaId)
    )
    const atividadesEtapa = atividadesDisponiveis.filter(a => a.etapa === etapa)
    const chamadasEtapa = chamadasDisponiveis.filter(r => r.etapa === etapa)

    return {
      etapa,
      turmas: turmasEtapa.length,
      alunos: alunosEtapa.length,
      atividades: atividadesEtapa.length,
      chamadas: chamadasEtapa.length
    }
  })

  return (
    <div className="space-y-6">
      {/* Cabeçalho do Dashboard */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground">
            Bem-vindo, {user.name}! Aqui está um resumo do sistema.
          </p>
        </div>
        <Badge variant="outline" className="text-sm">
          {user.role === 'ADM' ? 'Administrador' : 'Professor'}
        </Badge>
      </div>

      {/* Cards de Estatísticas Principais */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => onPageChange?.('turmas')}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Turmas</p>
                <p className="text-2xl font-bold">{totalTurmas}</p>
              </div>
              <div className="p-3 bg-blue-100 rounded-full">
                <GraduationCap className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => onPageChange?.('alunos')}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Alunos</p>
                <p className="text-2xl font-bold">{totalAlunos}</p>
              </div>
              <div className="p-3 bg-green-100 rounded-full">
                <Student className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => onPageChange?.('atividades')}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Atividades</p>
                <p className="text-2xl font-bold">{totalAtividades}</p>
              </div>
              <div className="p-3 bg-purple-100 rounded-full">
                <ClipboardText className="w-6 h-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => onPageChange?.('chamada')}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Chamadas Realizadas</p>
                <p className="text-2xl font-bold">{totalChamadas}</p>
              </div>
              <div className="p-3 bg-orange-100 rounded-full">
                <CheckSquare className="w-6 h-6 text-orange-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Cards de Estatísticas Secundárias */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Presenças Hoje</p>
                <p className="text-2xl font-bold">{presencasHoje}</p>
              </div>
              <div className="p-3 bg-emerald-100 rounded-full">
                <Users className="w-6 h-6 text-emerald-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Pontos Distribuídos</p>
                <p className="text-2xl font-bold">{totalPontosDistribuidos.toFixed(1)}</p>
              </div>
              <div className="p-3 bg-yellow-100 rounded-full">
                <TrendingUp className="w-6 h-6 text-yellow-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Estatísticas por Etapa */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ChartBar className="w-5 h-5" />
            Estatísticas por Etapa
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {estatisticasPorEtapa.map(({ etapa, turmas, alunos, atividades, chamadas }) => (
              <div key={etapa} className="p-4 border rounded-lg">
                <h3 className="font-semibold text-lg mb-3">{etapa}ª Etapa</h3>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Turmas:</span>
                    <span className="font-medium">{turmas}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Alunos:</span>
                    <span className="font-medium">{alunos}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Atividades:</span>
                    <span className="font-medium">{atividades}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Chamadas:</span>
                    <span className="font-medium">{chamadas}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Atividades Recentes */}
      {atividadesRecentes.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <ClipboardText className="w-5 h-5" />
                Atividades Recentes
              </CardTitle>
              <Button variant="ghost" size="sm" onClick={() => onPageChange?.('atividades')}>
                Ver todas
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {atividadesRecentes.map((atividade) => {
                const turma = turmas.find(t => t.id === atividade.turmaId)
                return (
                  <div key={atividade.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <h4 className="font-medium">{atividade.nome}</h4>
                      <p className="text-sm text-muted-foreground">
                        {turma?.nome} - {atividade.etapa}ª Etapa
                      </p>
                    </div>
                    <div className="text-right">
                      <Badge variant={atividade.tipo === 'comum' ? 'default' : 'secondary'}>
                        {atividade.tipo === 'comum' ? 'Comum' : 'Participação'}
                      </Badge>
                      <p className="text-sm text-muted-foreground mt-1">
                        {atividade.pontosTotais} pontos
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Ações Rápidas */}
      <Card>
        <CardHeader>
          <CardTitle>Ações Rápidas</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Button 
              variant="outline" 
              className="h-auto p-4 flex flex-col items-center gap-2"
              onClick={() => onPageChange?.('chamada')}
            >
              <CheckSquare className="w-6 h-6" />
              <span className="text-sm">Nova Chamada</span>
            </Button>
            
            <Button 
              variant="outline" 
              className="h-auto p-4 flex flex-col items-center gap-2"
              onClick={() => onPageChange?.('atividades')}
            >
              <ClipboardText className="w-6 h-6" />
              <span className="text-sm">Nova Atividade</span>
            </Button>
            
            <Button 
              variant="outline" 
              className="h-auto p-4 flex flex-col items-center gap-2"
              onClick={() => onPageChange?.('resultados')}
            >
              <ChartBar className="w-6 h-6" />
              <span className="text-sm">Ver Resultados</span>
            </Button>
            
            <Button 
              variant="outline" 
              className="h-auto p-4 flex flex-col items-center gap-2"
              onClick={() => onPageChange?.('analytics')}
            >
              <TrendingUp className="w-6 h-6" />
              <span className="text-sm">Análises</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}