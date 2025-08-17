import { useState } from 'react'
import { useKV } from '@github/spark/hooks'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ChartBar, TrendingUp, Users, Award, Calculator } from '@phosphor-icons/react'
import { User } from '../../App'
import { ParticipacaoAutomatica } from './ParticipacaoAutomatica'

interface ResultadosPageProps {
  user: User
}

interface ResultadoAluno {
  alunoId: string
  alunoNome: string
  totalPontos: number
  totalAtividades: number
  taxaPresenca: number
  atividades: {
    atividadeId: string
    atividadeNome: string
    presente: boolean
    pontos: number
  }[]
}

export function ResultadosPage({ user }: ResultadosPageProps) {
  const [atividades] = useKV('atividades', [])
  const [alunos] = useKV('alunos', [])
  const [turmas] = useKV('turmas', [])
  const [registros] = useKV('chamadas', [])
  
  const [turmaSelecionada, setTurmaSelecionada] = useState('')
  const [atividadeSelecionada, setAtividadeSelecionada] = useState('all')

  const getTurmasDisponiveis = () => {
    if (user.role === 'ADM') {
      return turmas
    }
    return turmas.filter((turma: any) => 
      user.turmasVinculadas?.includes(turma.id)
    )
  }

  const getAtividadesDaTurma = () => {
    if (!turmaSelecionada) return []
    
    let atividadesFiltradas = atividades.filter((atividade: any) => 
      atividade.turmaId === turmaSelecionada
    )
    
    if (user.role === 'PROFESSOR') {
      atividadesFiltradas = atividadesFiltradas.filter((atividade: any) => 
        atividade.professorId === user.id
      )
    }
    
    return atividadesFiltradas
  }

  const calcularResultados = (): ResultadoAluno[] => {
    if (!turmaSelecionada) return []
    
    const alunosDaTurma = alunos.filter((aluno: any) => aluno.turmaId === turmaSelecionada)
    const atividadesDaTurma = getAtividadesDaTurma()
    
    return alunosDaTurma.map((aluno: any) => {
      const atividadesAluno = atividadesDaTurma.map((atividade: any) => {
        // Buscar todos os registros do aluno para esta atividade
        const registrosAluno = registros.filter((r: any) => 
          r.alunoId === aluno.id && r.atividadeId === atividade.id
        )
        
        let presente = false
        let pontos = 0
        
        if (atividade.tipo === 'Participação') {
          // Para atividades de participação, calcular baseado na presença proporcional
          const presencasAluno = registrosAluno.filter(r => r.presente).length
          const totalAulas = atividade.quantidadeAulas || registrosAluno.length
          
          if (totalAulas > 0) {
            const porcentagemPresenca = presencasAluno / totalAulas
            pontos = Math.round((atividade.pontosMaximos * porcentagemPresenca) * 100) / 100
            presente = presencasAluno > 0 // Se teve pelo menos uma presença
          }
        } else if (atividade.tipo === 'Comum') {
          // Para atividades comuns, verificar se tem pelo menos um registro presente
          presente = registrosAluno.some(r => r.presente)
          if (presente) {
            pontos = atividade.pontosMaximos
          }
        }
        
        return {
          atividadeId: atividade.id,
          atividadeNome: atividade.nome,
          presente,
          pontos
        }
      })
      
      const totalPontos = atividadesAluno.reduce((sum, ativ) => sum + ativ.pontos, 0)
      const totalAtividades = atividadesAluno.length
      const presencas = atividadesAluno.filter(ativ => ativ.presente).length
      const taxaPresenca = totalAtividades > 0 ? (presencas / totalAtividades) * 100 : 0
      
      return {
        alunoId: aluno.id,
        alunoNome: aluno.nome,
        totalPontos,
        totalAtividades,
        taxaPresenca,
        atividades: atividadesAluno
      }
    })
  }
          pontos
        }
      })
      
      const totalPontos = atividadesAluno.reduce((sum, ativ) => sum + ativ.pontos, 0)
      const totalAtividades = atividadesAluno.length
      const presencas = atividadesAluno.filter(ativ => ativ.presente).length
      const taxaPresenca = totalAtividades > 0 ? (presencas / totalAtividades) * 100 : 0
      
      return {
        alunoId: aluno.id,
        alunoNome: aluno.nome,
        totalPontos,
        totalAtividades,
        taxaPresenca,
        atividades: atividadesAluno
      }
    })
  }

  const getEstatisticasGerais = () => {
    const resultados = calcularResultados()
    
    if (resultados.length === 0) {
      return {
        mediaPresenca: 0,
        mediaPontos: 0,
        totalAlunos: 0,
        melhorAluno: null,
        piorAluno: null
      }
    }
    
    const mediaPresenca = resultados.reduce((sum, r) => sum + r.taxaPresenca, 0) / resultados.length
    const mediaPontos = resultados.reduce((sum, r) => sum + r.totalPontos, 0) / resultados.length
    
    const resultadosOrdenados = [...resultados].sort((a, b) => b.totalPontos - a.totalPontos)
    
    return {
      mediaPresenca: Math.round(mediaPresenca),
      mediaPontos: Math.round(mediaPontos * 100) / 100,
      totalAlunos: resultados.length,
      melhorAluno: resultadosOrdenados[0],
      piorAluno: resultadosOrdenados[resultadosOrdenados.length - 1]
    }
  }

  const getResultadoPorAtividade = () => {
    if (!atividadeSelecionada || atividadeSelecionada === 'all') return null
    
    const atividade = atividades.find((a: any) => a.id === atividadeSelecionada)
    if (!atividade) return null
    
    const alunosDaTurma = alunos.filter((aluno: any) => aluno.turmaId === atividade.turmaId)
    const registrosDaAtividade = registros.filter((r: any) => r.atividadeId === atividadeSelecionada)
    
    const resultados = alunosDaTurma.map((aluno: any) => {
      const registro = registrosDaAtividade.find((r: any) => r.alunoId === aluno.id)
      const presente = registro?.presente || false
      
      let pontos = 0
      if (presente && atividade.tipo === 'Participação') {
        // Para atividades de participação, calcular baseado na presença proporcional
        const registrosAluno = registrosDaAtividade.filter((r: any) => r.alunoId === aluno.id)
        const presencasAluno = registrosAluno.filter(r => r.presente).length
        const porcentagemPresenca = atividade.quantidadeAulas > 0 
          ? presencasAluno / atividade.quantidadeAulas 
          : 0
        pontos = Math.min(
          Math.round((atividade.pontosMaximos * porcentagemPresenca) * 100) / 100,
          atividade.pontosMaximos
        )
      } else if (presente && atividade.tipo === 'Comum') {
        // Para atividades comuns, usar pontos máximos (será ajustado manualmente)
        pontos = atividade.pontosMaximos
      }
      
      return {
        alunoNome: aluno.nome,
        presente,
        pontos
      }
    })
    
    const presentes = resultados.filter(r => r.presente).length
    const ausentes = resultados.length - presentes
    const taxaPresenca = resultados.length > 0 ? (presentes / resultados.length) * 100 : 0
    
    return {
      atividade,
      resultados,
      presentes,
      ausentes,
      taxaPresenca
    }
  }

  const turmasDisponiveis = getTurmasDisponiveis()
  const atividadesDaTurma = getAtividadesDaTurma()
  const resultados = calcularResultados()
  const estatisticas = getEstatisticasGerais()
  const resultadoAtividade = getResultadoPorAtividade()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Resultados e Relatórios</h1>
        <p className="text-muted-foreground">Acompanhe o desempenho de presença dos alunos</p>
      </div>

      <Tabs defaultValue="geral" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="geral" className="flex items-center gap-2">
            <ChartBar className="h-4 w-4" />
            Resultados Gerais
          </TabsTrigger>
          <TabsTrigger value="participacao" className="flex items-center gap-2">
            <Calculator className="h-4 w-4" />
            Participação Automática
          </TabsTrigger>
        </TabsList>

        <TabsContent value="geral" className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Selecionar Turma</CardTitle>
              </CardHeader>
              <CardContent>
                <Select value={turmaSelecionada} onValueChange={setTurmaSelecionada}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione uma turma" />
                  </SelectTrigger>
                  <SelectContent>
                    {turmasDisponiveis.map((turma: any) => (
                      <SelectItem key={turma.id} value={turma.id || `turma-${turma.nome}`}>
                        {turma.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Analisar Atividade Específica</CardTitle>
              </CardHeader>
              <CardContent>
                <Select value={atividadeSelecionada} onValueChange={setAtividadeSelecionada}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione uma atividade" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas as atividades</SelectItem>
                    {atividadesDaTurma.map((atividade: any) => (
                      <SelectItem key={atividade.id} value={atividade.id || `atividade-${atividade.nome}`}>
                        {atividade.nome} - {atividade.tipo}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </CardContent>
            </Card>
          </div>

          {turmaSelecionada && (
            <>
              {/* Estatísticas Gerais */}
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Users className="h-4 w-4" />
                      Total de Alunos
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{estatisticas.totalAlunos}</div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <TrendingUp className="h-4 w-4" />
                      Média de Presença
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{estatisticas.mediaPresenca}%</div>
                    <Progress value={estatisticas.mediaPresenca} className="mt-2" />
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Award className="h-4 w-4" />
                      Média de Pontos
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{estatisticas.mediaPontos}</div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <ChartBar className="h-4 w-4" />
                      Atividades
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{atividadesDaTurma.length}</div>
                  </CardContent>
                </Card>
              </div>

              {/* Resultado por Atividade Específica */}
              {resultadoAtividade && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <ChartBar className="h-5 w-5" />
                      Resultado: {resultadoAtividade.atividade.nome}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid gap-4 md:grid-cols-3 mb-6">
                      <div className="text-center p-4 bg-green-50 rounded-lg">
                        <div className="text-2xl font-bold text-green-600">
                          {resultadoAtividade.presentes}
                        </div>
                        <div className="text-sm text-green-700">Presentes</div>
                      </div>
                      <div className="text-center p-4 bg-red-50 rounded-lg">
                        <div className="text-2xl font-bold text-red-600">
                          {resultadoAtividade.ausentes}
                        </div>
                        <div className="text-sm text-red-700">Ausentes</div>
                      </div>
                      <div className="text-center p-4 bg-blue-50 rounded-lg">
                        <div className="text-2xl font-bold text-blue-600">
                          {Math.round(resultadoAtividade.taxaPresenca)}%
                        </div>
                        <div className="text-sm text-blue-700">Taxa de Presença</div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h4 className="font-medium">Detalhes por Aluno:</h4>
                      {resultadoAtividade.resultados.map((resultado, index) => (
                        <div key={index} className="flex items-center justify-between p-2 rounded bg-muted">
                          <span className="font-medium">{resultado.alunoNome}</span>
                          <div className="flex items-center gap-2">
                            {resultado.pontos > 0 && (
                              <Badge variant="outline">{resultado.pontos} pts</Badge>
                            )}
                            <Badge variant={resultado.presente ? 'default' : 'secondary'}>
                              {resultado.presente ? 'Presente' : 'Ausente'}
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Ranking Geral de Alunos */}
              {atividadeSelecionada === 'all' && resultados.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Award className="h-5 w-5" />
                      Ranking de Desempenho
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {resultados
                        .sort((a, b) => b.totalPontos - a.totalPontos)
                        .map((resultado, index) => (
                          <div key={resultado.alunoId} className="flex items-center justify-between p-3 rounded-lg bg-muted">
                            <div className="flex items-center gap-3">
                              <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground text-sm font-bold">
                                {index + 1}
                              </div>
                              <div>
                                <p className="font-medium">{resultado.alunoNome}</p>
                                <p className="text-sm text-muted-foreground">
                                  {resultado.totalAtividades} atividade(s)
                                </p>
                              </div>
                            </div>
                            
                            <div className="text-right">
                              <div className="font-bold">{resultado.totalPontos} pontos</div>
                              <div className="text-sm text-muted-foreground">
                                {Math.round(resultado.taxaPresenca)}% presença
                              </div>
                            </div>
                          </div>
                        ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </>
          )}

          {!turmaSelecionada && (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-8">
                <ChartBar className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground text-center">
                  Selecione uma turma para visualizar os resultados
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="participacao">
          <ParticipacaoAutomatica user={user} />
        </TabsContent>
      </Tabs>
    </div>
  )
}