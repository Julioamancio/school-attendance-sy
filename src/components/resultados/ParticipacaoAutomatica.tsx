import { useState } from 'react'
import { useKV } from '@github/spark/hooks'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { toast } from 'sonner'
import { Calculator, Users, TrendingUp, Award } from '@phosphor-icons/react'
import { User } from '../../App'

interface ParticipacaoAutomaticaProps {
  user: User
}

interface ResultadoParticipacao {
  alunoId: string
  alunoNome: string
  totalPresencas: number
  totalAulas: number
  porcentagemPresenca: number
  pontosCalculados: number
  pontosMaximos: number
}

export function ParticipacaoAutomatica({ user }: ParticipacaoAutomaticaProps) {
  const [atividades] = useKV('atividades', [])
  const [alunos] = useKV('alunos', [])
  const [registros] = useKV('chamadas', [])
  const [atividadeSelecionada, setAtividadeSelecionada] = useState('')

  const getAtividadesParticipacao = () => {
    let atividadesFiltradas = atividades.filter((atividade: any) => atividade.tipo === 'Participação')
    
    if (user.role === 'PROFESSOR') {
      atividadesFiltradas = atividadesFiltradas.filter((atividade: any) => atividade.professorId === user.id)
    }
    
    return atividadesFiltradas
  }

  const calcularResultados = (): ResultadoParticipacao[] => {
    if (!atividadeSelecionada) return []
    
    const atividade = atividades.find((a: any) => a.id === atividadeSelecionada)
    if (!atividade || atividade.tipo !== 'Participação') return []
    
    const alunosDaTurma = alunos.filter((aluno: any) => aluno.turmaId === atividade.turmaId)
    const registrosAtividade = registros.filter((r: any) => r.atividadeId === atividadeSelecionada)
    
    return alunosDaTurma.map((aluno: any) => {
      const presencasAluno = registrosAtividade.filter((r: any) => 
        r.alunoId === aluno.id && r.presente
      ).length
      
      const porcentagemPresenca = atividade.quantidadeAulas > 0 
        ? (presencasAluno / atividade.quantidadeAulas) * 100 
        : 0
      
      const pontosCalculados = Math.min(
        Math.round((atividade.pontosMaximos * (presencasAluno / atividade.quantidadeAulas)) * 100) / 100,
        atividade.pontosMaximos
      )
      
      return {
        alunoId: aluno.id,
        alunoNome: aluno.nome,
        totalPresencas: presencasAluno,
        totalAulas: atividade.quantidadeAulas,
        porcentagemPresenca: Math.round(porcentagemPresenca * 100) / 100,
        pontosCalculados: isNaN(pontosCalculados) ? 0 : pontosCalculados,
        pontosMaximos: atividade.pontosMaximos
      }
    }).sort((a, b) => b.pontosCalculados - a.pontosCalculados)
  }

  const salvarResultados = () => {
    if (!atividadeSelecionada) {
      toast.error('Selecione uma atividade de participação')
      return
    }

    const resultados = calcularResultados()
    const atividade = atividades.find((a: any) => a.id === atividadeSelecionada)
    
    // Aqui você pode implementar a lógica para salvar os resultados
    // Por exemplo, em uma estrutura de notas/resultados
    toast.success(`Resultados da atividade "${atividade?.nome}" calculados automaticamente!`)
  }

  const atividadesParticipacao = getAtividadesParticipacao()
  const resultados = calcularResultados()
  const atividadeAtual = atividades.find((a: any) => a.id === atividadeSelecionada)

  const estatisticas = resultados.length > 0 ? {
    mediaPresenca: resultados.reduce((acc, r) => acc + r.porcentagemPresenca, 0) / resultados.length,
    mediaPontos: resultados.reduce((acc, r) => acc + r.pontosCalculados, 0) / resultados.length,
    maiorNota: Math.max(...resultados.map(r => r.pontosCalculados)),
    menorNota: Math.min(...resultados.map(r => r.pontosCalculados))
  } : null

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Resultados de Participação</h2>
          <p className="text-muted-foreground">
            Pontuação automática baseada na presença dos alunos
          </p>
        </div>
        
        {atividadeSelecionada && (
          <Button onClick={salvarResultados}>
            <Calculator className="mr-2 h-4 w-4" />
            Calcular Resultados
          </Button>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Selecionar Atividade de Participação
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Select value={atividadeSelecionada} onValueChange={setAtividadeSelecionada}>
            <SelectTrigger>
              <SelectValue placeholder="Selecione uma atividade de participação" />
            </SelectTrigger>
            <SelectContent>
              {atividadesParticipacao.map((atividade: any) => (
                <SelectItem key={atividade.id} value={atividade.id || `atividade-${atividade.nome}`}>
                  <div className="flex items-center gap-2">
                    <span>{atividade.nome}</span>
                    <Badge variant="outline">{atividade.turmaNome}</Badge>
                    <Badge variant="secondary">{atividade.etapa}ª Etapa</Badge>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          {atividadeAtual && (
            <div className="mt-4 p-4 bg-muted rounded-lg">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">Turma:</span>
                  <p className="font-medium">{atividadeAtual.turmaNome}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Total de aulas:</span>
                  <p className="font-medium">{atividadeAtual.quantidadeAulas}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Pontos máximos:</span>
                  <p className="font-medium">{atividadeAtual.pontosMaximos}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Período:</span>
                  <p className="font-medium">
                    {new Date(atividadeAtual.dataInicio).toLocaleDateString('pt-BR')} - {new Date(atividadeAtual.dataFim).toLocaleDateString('pt-BR')}
                  </p>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {estatisticas && (
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">Presença Média</span>
              </div>
              <p className="text-2xl font-bold mt-1">{estatisticas.mediaPresenca.toFixed(1)}%</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <Calculator className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">Pontos Médios</span>
              </div>
              <p className="text-2xl font-bold mt-1">{estatisticas.mediaPontos.toFixed(1)}</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">Maior Nota</span>
              </div>
              <p className="text-2xl font-bold mt-1">{estatisticas.maiorNota.toFixed(1)}</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">Menor Nota</span>
              </div>
              <p className="text-2xl font-bold mt-1">{estatisticas.menorNota.toFixed(1)}</p>
            </CardContent>
          </Card>
        </div>
      )}

      {resultados.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calculator className="h-5 w-5" />
              Resultados Calculados
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {resultados.map((resultado) => (
                <div
                  key={resultado.alunoId}
                  className="flex items-center justify-between p-4 rounded-lg border bg-card"
                >
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-2">
                      <p className="font-medium">{resultado.alunoNome}</p>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">
                          {resultado.totalPresencas}/{resultado.totalAulas} aulas
                        </Badge>
                        <Badge variant={resultado.porcentagemPresenca >= 75 ? 'default' : 'destructive'}>
                          {resultado.porcentagemPresenca}%
                        </Badge>
                        <Badge variant="secondary" className="font-bold">
                          {resultado.pontosCalculados} pts
                        </Badge>
                      </div>
                    </div>
                    
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>Progresso de presença</span>
                        <span>{resultado.pontosCalculados}/{resultado.pontosMaximos} pontos</span>
                      </div>
                      <Progress 
                        value={resultado.porcentagemPresenca} 
                        className="h-2"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
            
            <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm text-blue-700">
                <strong>Cálculo automático:</strong> Os pontos são calculados proporcionalmente à presença do aluno. 
                Por exemplo, se um aluno esteve presente em 80% das aulas, receberá 80% dos pontos máximos da atividade.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {atividadeSelecionada && resultados.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-8">
            <Calculator className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground text-center">
              Nenhum registro de presença encontrado para esta atividade
            </p>
            <p className="text-sm text-muted-foreground mt-2">
              Faça o lançamento de chamadas para ver os resultados calculados
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}