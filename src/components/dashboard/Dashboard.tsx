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
  const [professores] = useKV('professores', [])
  const [alunos] = useKV<Aluno[]>('alunos', [])
  const [atividades] = useKV<Atividade[]>('atividades', [])
  const [chamadas] = useKV<Chamada[]>('chamadas', [])
  
  const [stats, setStats] = useState({
    totalChamadas: 0,
    taxaPresenca: '0%',
    totalPresencas: 0,
    totalAlunos: 0
  })

  // Recalcular estatísticas sempre que os dados mudarem
  useEffect(() => {
    const calcularEstatisticas = () => {
      // Filtrar dados baseado no perfil do usuário
      const turmasUsuario = user.role === 'ADM' 
        ? turmas 
        : turmas.filter(t => user.turmasVinculadas?.includes(t.id))

      const atividadesUsuario = user.role === 'ADM' 
        ? atividades 
        : atividades.filter(a => user.turmasVinculadas?.includes(a.turmaId))

      const chamadasUsuario = user.role === 'ADM' 
        ? chamadas 
        : chamadas.filter(c => {
            const atividade = atividades.find(a => a.id === c.atividadeId)
            return atividade && user.turmasVinculadas?.includes(atividade.turmaId)
          })

      // Contar chamadas únicas (por atividade + data)
      const chamadasUnicas = new Set()
      chamadasUsuario.forEach(chamada => {
        if (chamada?.atividadeId && chamada?.data) {
          chamadasUnicas.add(`${chamada.atividadeId}-${chamada.data}`)
        }
      })

      // Calcular presenças
      let totalPresencas = 0
      let totalPossivel = 0

      chamadasUsuario.forEach(chamada => {
        if (chamada?.presencas) {
          Object.values(chamada.presencas).forEach(presente => {
            if (presente) totalPresencas++
            totalPossivel++
          })
        }
      })

      const taxaPresenca = totalPossivel > 0 
        ? `${Math.round((totalPresencas / totalPossivel) * 100)}%` 
        : '0%'

      // Contar alunos únicos do usuário
      const alunosUsuario = user.role === 'ADM' 
        ? alunos 
        : alunos.filter(a => user.turmasVinculadas?.includes(a.turmaId))

      setStats({
        totalChamadas: chamadasUnicas.size,
        taxaPresenca,
        totalPresencas,
        totalAlunos: alunosUsuario.length
      })
    }

    calcularEstatisticas()
  }, [turmas, alunos, atividades, chamadas, user])

  // Filtrar dados baseado no perfil do usuário
  const turmasDisponiveis = user.role === 'ADM' 
    ? turmas 
    : turmas.filter(t => user.turmasVinculadas?.includes(t.id))

  const atividadesDisponiveis = user.role === 'ADM' 
    ? atividades 
    : atividades.filter(a => user.turmasVinculadas?.includes(a.turmaId))

  const alunosDisponiveis = user.role === 'ADM' 
    ? alunos 
    : alunos.filter(a => user.turmasVinculadas?.includes(a.turmaId))

  // Atividades recentes (últimas 5)
  const atividadesRecentes = atividadesDisponiveis
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Dashboard</h1>
        <p className="text-muted-foreground">
          Bem-vindo, {user.name}! Aqui está um resumo do sistema.
        </p>
      </div>

      {/* Cards de Estatísticas */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Turmas</CardTitle>
            <GraduationCap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{turmasDisponiveis.length}</div>
            <p className="text-xs text-muted-foreground">
              {user.role === 'ADM' ? 'Todas as turmas' : 'Turmas vinculadas'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Alunos</CardTitle>
            <Student className="h-4 w-4 text-muted-foreground" />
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
            <CardTitle className="text-sm font-medium">Chamadas Realizadas</CardTitle>
            <CheckSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalChamadas}</div>
            <p className="text-xs text-muted-foreground">
              Sessões de chamada
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Taxa de Presença</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.taxaPresenca}</div>
            <p className="text-xs text-muted-foreground">
              Presença geral
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Turmas */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <GraduationCap className="w-5 h-5" />
                Suas Turmas
              </CardTitle>
            </div>
            <Button variant="outline" size="sm">
              <ArrowRight className="w-4 h-4" />
            </Button>
          </CardHeader>
          <CardContent>
            {turmasDisponiveis.length === 0 ? (
              <div className="text-center py-6 text-muted-foreground">
                <GraduationCap className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>Nenhuma turma encontrada</p>
              </div>
            ) : (
              <div className="space-y-3">
                {turmasDisponiveis.slice(0, 5).map(turma => (
                  <div key={turma.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <p className="font-medium">{turma.nome}</p>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <span>{turma.ano}</span>
                        <Badge variant="outline">{turma.periodo}</Badge>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium">
                        {alunos.filter(a => a.turmaId === turma.id).length} alunos
                      </p>
                    </div>
                  </div>
                ))}
                {turmasDisponiveis.length > 5 && (
                  <p className="text-sm text-muted-foreground text-center">
                    +{turmasDisponiveis.length - 5} mais turmas
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Atividades Recentes */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <ClipboardText className="w-5 h-5" />
                Atividades Recentes
              </CardTitle>
            </div>
            <Button variant="outline" size="sm">
              <ArrowRight className="w-4 h-4" />
            </Button>
          </CardHeader>
          <CardContent>
            {atividadesRecentes.length === 0 ? (
              <div className="text-center py-6 text-muted-foreground">
                <ClipboardText className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>Nenhuma atividade encontrada</p>
              </div>
            ) : (
              <div className="space-y-3">
                {atividadesRecentes.map(atividade => (
                  <div key={atividade.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex-1">
                      <p className="font-medium">{atividade.nome}</p>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <span>{atividade.turmaNome}</span>
                        <Badge variant={atividade.tipo === 'Participação' ? 'default' : 'secondary'}>
                          {atividade.tipo}
                        </Badge>
                        <span>Etapa {atividade.etapa}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium">{atividade.valorTotal} pts</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Resumo Rápido */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5" />
            Resumo Rápido
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="text-3xl font-bold text-primary mb-2">
                {professores.length}
              </div>
              <p className="text-sm text-muted-foreground">Professores Cadastrados</p>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-primary mb-2">
                {atividadesDisponiveis.length}
              </div>
              <p className="text-sm text-muted-foreground">Atividades Criadas</p>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-primary mb-2">
                {stats.totalPresencas}
              </div>
              <p className="text-sm text-muted-foreground">Presenças Registradas</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}