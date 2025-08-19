import { useKV } from '@github/spark/hooks'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { useState } from 'react'
import { ChartBar, Student, ClipboardText } from '@phosphor-icons/react'
import { User } from '../../App'

interface ResultadosPageProps {
  user: User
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

interface Turma {
  id: string
  nome: string
  ano: string
  periodo: 'Manhã' | 'Tarde' | 'Noite'
  professorId?: string
  professorNome?: string
  totalAlunos: number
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

export function ResultadosPage({ user }: ResultadosPageProps) {
  const [turmas] = useKV<Turma[]>('turmas', [])
  const [alunos] = useKV<Aluno[]>('alunos', [])
  const [atividades] = useKV<Atividade[]>('atividades', [])
  const [chamadas] = useKV<Chamada[]>('chamadas', [])
  
  const [turmaSelected, setTurmaSelected] = useState<string>('')
  const [etapaSelected, setEtapaSelected] = useState<string>('')

  // Filtrar turmas baseado no papel do usuário
  const turmasFiltered = user.role === 'PROFESSOR' 
    ? turmas.filter(t => user.turmasVinculadas?.includes(t.id))
    : turmas

  // Calcular resultados por aluno
  const getResultadosAlunos = () => {
    if (!turmaSelected) return []
    
    const alunosTurma = alunos.filter(a => a.turmaId === turmaSelected)
    const atividadesTurma = atividades.filter(a => a.turmaId === turmaSelected)
    const chamadasTurma = chamadas.filter(c => c.turmaId === turmaSelected)
    
    return alunosTurma.map(aluno => {
      let totalPontos = 0
      let totalPresencas = 0
      let totalChamadas = 0
      
      chamadasTurma.forEach(chamada => {
        if (etapaSelected === '' || chamada.etapa.toString() === etapaSelected) {
          if (chamada.presencas[aluno.id] !== undefined) {
            totalChamadas++
            if (chamada.presencas[aluno.id]) {
              totalPresencas++
            }
            totalPontos += chamada.pontosAtribuidos[aluno.id] || 0
          }
        }
      })
      
      const percentualPresenca = totalChamadas > 0 ? (totalPresencas / totalChamadas) * 100 : 0
      
      return {
        ...aluno,
        totalPontos: Math.round(totalPontos * 100) / 100,
        totalPresencas,
        totalChamadas,
        percentualPresenca: Math.round(percentualPresenca * 100) / 100
      }
    })
  }

  const resultados = getResultadosAlunos()
  const turmaSelectedObj = turmas.find(t => t.id === turmaSelected)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <ChartBar className="w-8 h-8 text-primary" />
        <div>
          <h1 className="text-2xl font-bold text-foreground">Resultados e Relatórios</h1>
          <p className="text-muted-foreground">Visualize o desempenho dos alunos</p>
        </div>
      </div>

      {/* Filtros */}
      <Card>
        <CardHeader>
          <CardTitle>Filtros</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Turma</label>
              <Select value={turmaSelected} onValueChange={setTurmaSelected}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione uma turma" />
                </SelectTrigger>
                <SelectContent>
                  {turmasFiltered.map((turma) => (
                    <SelectItem key={turma.id} value={turma.id}>
                      {turma.nome} - {turma.ano} ({turma.periodo})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Etapa</label>
              <Select value={etapaSelected} onValueChange={setEtapaSelected}>
                <SelectTrigger>
                  <SelectValue placeholder="Todas as etapas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Todas as Etapas</SelectItem>
                  <SelectItem value="1">1ª Etapa</SelectItem>
                  <SelectItem value="2">2ª Etapa</SelectItem>
                  <SelectItem value="3">3ª Etapa</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Resultados */}
      {turmaSelected ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Student className="w-5 h-5" />
              Desempenho dos Alunos - {turmaSelectedObj?.nome}
              {etapaSelected && <Badge>Etapa {etapaSelected}</Badge>}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {resultados.length > 0 ? (
              <div className="space-y-4">
                {/* Resumo */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                  <div className="bg-blue-50 p-4 rounded-lg">
                    <p className="text-2xl font-bold text-blue-600">{resultados.length}</p>
                    <p className="text-sm text-blue-600">Total de Alunos</p>
                  </div>
                  <div className="bg-green-50 p-4 rounded-lg">
                    <p className="text-2xl font-bold text-green-600">
                      {Math.round((resultados.reduce((acc, r) => acc + r.percentualPresenca, 0) / resultados.length) * 100) / 100}%
                    </p>
                    <p className="text-sm text-green-600">Presença Média</p>
                  </div>
                  <div className="bg-purple-50 p-4 rounded-lg">
                    <p className="text-2xl font-bold text-purple-600">
                      {Math.round((resultados.reduce((acc, r) => acc + r.totalPontos, 0) / resultados.length) * 100) / 100}
                    </p>
                    <p className="text-sm text-purple-600">Pontos Médios</p>
                  </div>
                  <div className="bg-orange-50 p-4 rounded-lg">
                    <p className="text-2xl font-bold text-orange-600">
                      {resultados.filter(r => r.percentualPresenca >= 75).length}
                    </p>
                    <p className="text-sm text-orange-600">Com +75% Presença</p>
                  </div>
                </div>

                {/* Lista de Alunos */}
                <div className="space-y-3">
                  {resultados
                    .sort((a, b) => b.percentualPresenca - a.percentualPresenca)
                    .map((resultado, index) => (
                    <div
                      key={resultado.id}
                      className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-medium">
                          {index + 1}
                        </div>
                        <div>
                          <p className="font-medium">{resultado.nome}</p>
                          <p className="text-sm text-muted-foreground">{resultado.email}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-6">
                        <div className="text-center">
                          <p className="text-sm font-medium">{resultado.totalPresencas}/{resultado.totalChamadas}</p>
                          <p className="text-xs text-muted-foreground">Presenças</p>
                        </div>
                        
                        <div className="text-center">
                          <Badge 
                            variant={
                              resultado.percentualPresenca >= 75 ? 'default' :
                              resultado.percentualPresenca >= 50 ? 'secondary' : 'destructive'
                            }
                          >
                            {resultado.percentualPresenca}%
                          </Badge>
                          <p className="text-xs text-muted-foreground mt-1">Frequência</p>
                        </div>
                        
                        <div className="text-center">
                          <p className="text-sm font-medium">{resultado.totalPontos}</p>
                          <p className="text-xs text-muted-foreground">Pontos</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <Student className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">Nenhum resultado encontrado</h3>
                <p className="text-muted-foreground">
                  Esta turma não possui dados de chamadas ainda
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="text-center py-8">
            <ClipboardText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">Selecione uma turma</h3>
            <p className="text-muted-foreground">
              Escolha uma turma para visualizar os resultados dos alunos
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}