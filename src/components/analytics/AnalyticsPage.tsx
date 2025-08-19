import { useKV } from '@github/spark/hooks'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { TrendUp, Users, ClipboardText, CheckSquare, Calendar } from '@phosphor-icons/react'
import { User } from '../../App'

interface AnalyticsPageProps {
  user: User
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

export function AnalyticsPage({ user }: AnalyticsPageProps) {
  const [turmas] = useKV<Turma[]>('turmas', [])
  const [alunos] = useKV<Aluno[]>('alunos', [])
  const [atividades] = useKV<Atividade[]>('atividades', [])
  const [chamadas] = useKV<Chamada[]>('chamadas', [])

  // Filtrar dados baseado no papel do usuário
  const turmasFiltered = user.role === 'PROFESSOR' 
    ? turmas.filter(t => user.turmasVinculadas?.includes(t.id))
    : turmas

  const atividadesFiltered = user.role === 'PROFESSOR'
    ? atividades.filter(a => a.professorId === user.id)
    : atividades

  const chamadasFiltered = user.role === 'PROFESSOR'
    ? chamadas.filter(c => c.createdBy === user.id)
    : chamadas

  // Cálculos de estatísticas
  const totalPresencas = chamadasFiltered.reduce((acc, chamada) => {
    return acc + Object.values(chamada.presencas).filter(Boolean).length
  }, 0)

  const totalAusencias = chamadasFiltered.reduce((acc, chamada) => {
    return acc + Object.values(chamada.presencas).filter(p => !p).length
  }, 0)

  const percentualPresencaGeral = totalPresencas + totalAusencias > 0 
    ? Math.round((totalPresencas / (totalPresencas + totalAusencias)) * 100) 
    : 0

  // Análise por período
  const estatisticasPorPeriodo = turmasFiltered.reduce((acc, turma) => {
    if (!acc[turma.periodo]) {
      acc[turma.periodo] = {
        turmas: 0,
        alunos: 0,
        atividades: 0,
        chamadas: 0
      }
    }
    
    acc[turma.periodo].turmas++
    acc[turma.periodo].alunos += alunos.filter(a => a.turmaId === turma.id).length
    acc[turma.periodo].atividades += atividadesFiltered.filter(a => a.turmaId === turma.id).length
    acc[turma.periodo].chamadas += chamadasFiltered.filter(c => c.turmaId === turma.id).length
    
    return acc
  }, {} as Record<string, { turmas: number, alunos: number, atividades: number, chamadas: number }>)

  // Análise por etapa
  const estatisticasPorEtapa = [1, 2, 3].map(etapa => {
    const atividadesEtapa = atividadesFiltered.filter(a => a.etapa === etapa)
    const chamadasEtapa = chamadasFiltered.filter(c => c.etapa === etapa)
    
    return {
      etapa,
      atividades: atividadesEtapa.length,
      chamadas: chamadasEtapa.length,
      participacao: atividadesEtapa.filter(a => a.tipo === 'Participação').length,
      comum: atividadesEtapa.filter(a => a.tipo === 'Comum').length
    }
  })

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <TrendUp className="w-8 h-8 text-primary" />
        <div>
          <h1 className="text-2xl font-bold text-foreground">Análises e Relatórios</h1>
          <p className="text-muted-foreground">Visualize estatísticas e insights do sistema</p>
        </div>
      </div>

      {/* Estatísticas Gerais */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              {user.role === 'ADM' ? 'Total de Turmas' : 'Minhas Turmas'}
            </CardTitle>
            <Users className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{turmasFiltered.length}</div>
            <p className="text-xs text-muted-foreground">
              Turmas ativas
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Alunos</CardTitle>
            <Users className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {turmasFiltered.reduce((acc, turma) => 
                acc + alunos.filter(a => a.turmaId === turma.id).length, 0
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Alunos matriculados
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Atividades Criadas</CardTitle>
            <ClipboardText className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{atividadesFiltered.length}</div>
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
            <div className="text-2xl font-bold">{chamadasFiltered.length}</div>
            <p className="text-xs text-muted-foreground">
              Registros de presença
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Frequência Geral */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="w-5 h-5" />
            Frequência Geral
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="text-3xl font-bold text-green-600">{totalPresencas}</div>
              <p className="text-sm text-muted-foreground">Total de Presenças</p>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-red-600">{totalAusencias}</div>
              <p className="text-sm text-muted-foreground">Total de Ausências</p>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-blue-600">{percentualPresencaGeral}%</div>
              <p className="text-sm text-muted-foreground">Percentual de Presença</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Estatísticas por Período */}
      <Card>
        <CardHeader>
          <CardTitle>Distribuição por Período</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {Object.entries(estatisticasPorPeriodo).map(([periodo, stats]) => (
              <div key={periodo} className="border rounded-lg p-4">
                <h4 className="font-semibold mb-3 text-center">{periodo}</h4>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm">Turmas:</span>
                    <span className="font-medium">{stats.turmas}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm">Alunos:</span>
                    <span className="font-medium">{stats.alunos}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm">Atividades:</span>
                    <span className="font-medium">{stats.atividades}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm">Chamadas:</span>
                    <span className="font-medium">{stats.chamadas}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Estatísticas por Etapa */}
      <Card>
        <CardHeader>
          <CardTitle>Distribuição por Etapa</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {estatisticasPorEtapa.map((stats) => (
              <div key={stats.etapa} className="border rounded-lg p-4">
                <h4 className="font-semibold mb-3 text-center">{stats.etapa}ª Etapa</h4>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm">Atividades:</span>
                    <span className="font-medium">{stats.atividades}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm">Chamadas:</span>
                    <span className="font-medium">{stats.chamadas}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm">Participação:</span>
                    <span className="font-medium">{stats.participacao}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm">Comum:</span>
                    <span className="font-medium">{stats.comum}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Resumo do Sistema */}
      <Card>
        <CardHeader>
          <CardTitle>Resumo do Sistema</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            <div>
              <div className="text-lg font-bold text-blue-600">
                {atividadesFiltered.filter(a => a.tipo === 'Participação').length}
              </div>
              <p className="text-xs text-muted-foreground">Atividades de Participação</p>
            </div>
            <div>
              <div className="text-lg font-bold text-green-600">
                {atividadesFiltered.filter(a => a.tipo === 'Comum').length}
              </div>
              <p className="text-xs text-muted-foreground">Atividades Comuns</p>
            </div>
            <div>
              <div className="text-lg font-bold text-purple-600">
                {chamadasFiltered.filter(c => c.tipo === 'normal').length}
              </div>
              <p className="text-xs text-muted-foreground">Chamadas Normais</p>
            </div>
            <div>
              <div className="text-lg font-bold text-orange-600">
                {chamadasFiltered.filter(c => c.tipo === 'lote').length}
              </div>
              <p className="text-xs text-muted-foreground">Chamadas em Lote</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}