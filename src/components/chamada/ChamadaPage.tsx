import { useState, useEffect } from 'react'
import { useKV } from '@github/spark/hooks'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toast } from 'sonner'
import { CheckSquare, Clock, Users, Save, Calculator, CheckCircle, XCircle, Zap, Calendar, History, Trash2, FileSpreadsheet, SquaresFour, Edit, Trash, Shuffle } from '@phosphor-icons/react'
import { User } from '../../App'
import { calcularPontuacaoParticipacao, calcularResultadosAtividade, type RegistroPresenca } from '../../lib/participacao-automatica'
import { ExcelExporter } from '../../lib/excel-export'

interface ChamadaPageProps {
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
  etapa?: number
}

interface Atividade {
  id: string
  nome: string
  descricao: string
  turmaId: string
  turmaNome: string
  tipo: 'Comum' | 'Participação'
  etapa: '1' | '2' | '3'
  diaSemana: 'Segunda' | 'Terça' | 'Quarta' | 'Quinta' | 'Sexta'
  dataInicio: string
  dataFim: string
  professorId: string
  professorNome: string
  pontosMaximos: number
  quantidadeAulas: number
}

interface ChamadaRegistro {
  id: string
  atividadeId: string
  alunoId: string
  presente: boolean
  data: string
  tipo: 'normal' | 'lote' | 'aleatoria'
  etapa: number
}

export function ChamadaPage({ user }: ChamadaPageProps) {
  const [atividades] = useKV<Atividade[]>('atividades', [])
  const [alunos] = useKV<Aluno[]>('alunos', [])
  const [turmas] = useKV<Turma[]>('turmas', [])
  const [professores] = useKV('professores', [])
  const [registros, setRegistros] = useKV<ChamadaRegistro[]>('chamadas', [])
  const [resultadosParticipacao, setResultadosParticipacao] = useKV('resultados_participacao', [])
  const [historicoAusencias, setHistoricoAusencias] = useKV<Record<string, number>>('historico_ausencias_aleatorias', {})
  
  // Estados para chamada normal
  const [atividadeSelecionada, setAtividadeSelecionada] = useState('')
  const [presencas, setPresencas] = useState<Record<string, boolean>>({})
  const [dataChamadaNormal, setDataChamadaNormal] = useState(new Date().toISOString().split('T')[0])
  const [salvando, setSalvando] = useState(false)
  
  // Estados para chamada em lote
  const [isChamadaLoteOpen, setIsChamadaLoteOpen] = useState(false)
  const [turmaSelecionadaLote, setTurmaSelecionadaLote] = useState('')
  const [etapasSelecionadasLote, setEtapasSelecionadasLote] = useState<number[]>([])
  const [dataChamadaLote, setDataChamadaLote] = useState(new Date().toISOString().split('T')[0])
  const [presencasLote, setPresencasLote] = useState<Record<string, Record<string, boolean>>>({})
  
  // Estados para chamada aleatória 80%
  const [isChamadaAleatoriaOpen, setIsChamadaAleatoriaOpen] = useState(false)
  const [turmaSelecionadaAleatoria, setTurmaSelecionadaAleatoria] = useState('')
  const [etapaSelecionadaAleatoria, setEtapaSelecionadaAleatoria] = useState('')
  const [atividadeSelecionadaAleatoria, setAtividadeSelecionadaAleatoria] = useState('')
  const [dataChamadaAleatoria, setDataChamadaAleatoria] = useState(new Date().toISOString().split('T')[0])
  
  // Estados para visualização organizada
  const [isVisualizacaoOpen, setIsVisualizacaoOpen] = useState(false)
  const [turmaSelecionadaVis, setTurmaSelecionadaVis] = useState('')
  const [etapaSelecionadaVis, setEtapaSelecionadaVis] = useState('all')
  
  // Estados para histórico
  const [isHistoricoOpen, setIsHistoricoOpen] = useState(false)

  // Filtrar turmas baseado no usuário
  const turmasDisponiveis = user.role === 'ADM' 
    ? turmas 
    : turmas.filter(turma => user.turmasVinculadas?.includes(turma.id))

  // Obter atividade selecionada com informação da etapa
  const atividade = atividades.find(a => a.id === atividadeSelecionada)
  const turmaAtividade = atividade ? turmas.find(t => t.id === atividade.turmaId) : null

  // Obter alunos da atividade selecionada
  const alunosAtividade = atividade 
    ? alunos.filter(a => a.turmaId === atividade.turmaId)
    : []

  // Verificar se todos os pontos foram atribuídos
  const verificarPontosCompletos = (atividadeId: string, etapa: number) => {
    const registrosAtividade = registros.filter(r => r.atividadeId === atividadeId)
    const alunosEtapa = alunos.filter(a => {
      const turmaAluno = turmas.find(t => t.id === a.turmaId)
      return turmaAluno?.etapa === etapa
    })
    
    return alunosEtapa.every(aluno => 
      registrosAtividade.some(r => r.alunoId === aluno.id)
    )
  }

  // Função para salvar chamada normal
  const salvarChamadaNormal = async () => {
    if (!atividadeSelecionada) {
      toast.error(
        'Selecione uma atividade',
        {
          icon: <XCircle className="h-4 w-4" />
        }
      )
      return
    }

    setSalvando(true)
    try {
      const novosRegistros: ChamadaRegistro[] = alunosAtividade.map(aluno => ({
        id: `${atividadeSelecionada}-${aluno.id}-${dataChamadaNormal}`,
        atividadeId: atividadeSelecionada,
        alunoId: aluno.id,
        presente: presencas[aluno.id] || false,
        data: dataChamadaNormal,
        tipo: 'normal' as const,
        etapa: parseInt(atividade?.etapa || '0')
      }))

      // Remover registros anteriores para esta atividade e data
      const registrosFiltrados = registros.filter(r => 
        !(r.atividadeId === atividadeSelecionada && r.data === dataChamadaNormal)
      )

      setRegistros([...registrosFiltrados, ...novosRegistros])
      
      // Verificar se todos os pontos foram atribuídos
      const pontosCompletos = verificarPontosCompletos(atividadeSelecionada, parseInt(atividade?.etapa || '0'))
      
      toast.success(
        `Chamada salva com sucesso! ${pontosCompletos ? '✅ Pontos completos' : '⚠️ Pontos incompletos'}`,
        {
          icon: <CheckCircle className="h-4 w-4" />
        }
      )
      setPresencas({})
    } catch (error) {
      toast.error(
        'Erro ao salvar chamada',
        {
          icon: <XCircle className="h-4 w-4" />
        }
      )
    } finally {
      setSalvando(false)
    }
  }

  // Função para chamada em lote
  const executarChamadaLote = async () => {
    if (!turmaSelecionadaLote || etapasSelecionadasLote.length === 0) {
      toast.error(
        'Selecione turma e etapas',
        {
          icon: <XCircle className="h-4 w-4" />
        }
      )
      return
    }

    try {
      const atividadesDaTurma = atividades.filter(a => 
        a.turmaId === turmaSelecionadaLote && 
        etapasSelecionadasLote.includes(parseInt(a.etapa))
      )

      if (atividadesDaTurma.length === 0) {
        toast.error(
          'Nenhuma atividade encontrada para as etapas selecionadas',
          {
            icon: <XCircle className="h-4 w-4" />
          }
        )
        return
      }

      const alunosDaTurma = alunos.filter(a => a.turmaId === turmaSelecionadaLote)
      const novosRegistros: ChamadaRegistro[] = []

      atividadesDaTurma.forEach(atividade => {
        alunosDaTurma.forEach(aluno => {
          const presente = presencasLote[atividade.id]?.[aluno.id] || false
          novosRegistros.push({
            id: `${atividade.id}-${aluno.id}-${dataChamadaLote}`,
            atividadeId: atividade.id,
            alunoId: aluno.id,
            presente,
            data: dataChamadaLote,
            tipo: 'lote',
            etapa: parseInt(atividade.etapa)
          })
        })
      })

      // Remover registros anteriores para esta data e atividades
      const atividadeIds = atividadesDaTurma.map(a => a.id)
      const registrosFiltrados = registros.filter(r => 
        !(atividadeIds.includes(r.atividadeId) && r.data === dataChamadaLote)
      )

      setRegistros([...registrosFiltrados, ...novosRegistros])

      // Verificar pontos para cada etapa
      const pontosCompletos = etapasSelecionadasLote.every(etapa => 
        verificarPontosCompletos(atividadesDaTurma.find(a => parseInt(a.etapa) === etapa)?.id || '', etapa)
      )

      toast.success(
        `Chamada em lote salva! ${pontosCompletos ? '✅ Pontos completos' : '⚠️ Verificar pontos'}`,
        {
          icon: <CheckCircle className="h-4 w-4" />
        }
      )
      setIsChamadaLoteOpen(false)
      setPresencasLote({})
    } catch (error) {
      toast.error(
        'Erro ao executar chamada em lote',
        {
          icon: <XCircle className="h-4 w-4" />
        }
      )
    }
  }

  // Função para chamada aleatória 80%
  const executarChamadaAleatoria = async () => {
    if (!turmaSelecionadaAleatoria || !etapaSelecionadaAleatoria || !atividadeSelecionadaAleatoria) {
      toast.error(
        'Preencha todos os campos',
        {
          icon: <XCircle className="h-4 w-4" />
        }
      )
      return
    }

    try {
      const alunosDaTurma = alunos.filter(a => a.turmaId === turmaSelecionadaAleatoria)
      
      // Filtrar alunos que não foram chamados recentemente (para evitar repetição excessiva)
      const alunosDisponiveis = alunosDaTurma.filter(aluno => {
        const ausenciasRecentes = historicoAusencias[aluno.id] || 0
        return ausenciasRecentes < 3 // Limite de 3 ausências aleatórias
      })

      if (alunosDisponiveis.length === 0) {
        toast.error(
          'Todos os alunos já foram chamados várias vezes',
          {
            icon: <XCircle className="h-4 w-4" />
          }
        )
        return
      }

      // Selecionar 80% dos alunos aleatoriamente
      const quantidadeAlunos = Math.ceil(alunosDisponiveis.length * 0.8)
      const alunosSelecionados = [...alunosDisponiveis]
        .sort(() => Math.random() - 0.5)
        .slice(0, quantidadeAlunos)

      const novosRegistros: ChamadaRegistro[] = alunosSelecionados.map(aluno => ({
        id: `${atividadeSelecionadaAleatoria}-${aluno.id}-${dataChamadaAleatoria}`,
        atividadeId: atividadeSelecionadaAleatoria,
        alunoId: aluno.id,
        presente: false, // Inicialmente ausente para chamada aleatória
        data: dataChamadaAleatoria,
        tipo: 'aleatoria',
        etapa: parseInt(etapaSelecionadaAleatoria)
      }))

      // Atualizar histórico de ausências
      const novoHistorico = { ...historicoAusencias }
      alunosSelecionados.forEach(aluno => {
        novoHistorico[aluno.id] = (novoHistorico[aluno.id] || 0) + 1
      })
      setHistoricoAusencias(novoHistorico)

      // Remover registros anteriores para esta atividade e data
      const registrosFiltrados = registros.filter(r => 
        !(r.atividadeId === atividadeSelecionadaAleatoria && r.data === dataChamadaAleatoria)
      )

      setRegistros([...registrosFiltrados, ...novosRegistros])
      
      toast.success(
        `Chamada aleatória criada para ${alunosSelecionados.length} alunos`,
        {
          icon: <Shuffle className="h-4 w-4" />
        }
      )
      setIsChamadaAleatoriaOpen(false)
    } catch (error) {
      toast.error(
        'Erro ao executar chamada aleatória',
        {
          icon: <XCircle className="h-4 w-4" />
        }
      )
    }
  }

  // Função para deletar registro
  const deletarRegistro = (registroId: string) => {
    setRegistros(registros.filter(r => r.id !== registroId))
    toast.success(
      'Registro deletado',
      {
        icon: <Trash2 className="h-4 w-4" />
      }
    )
  }

  // Função para editar presença
  const editarPresenca = (registroId: string, presente: boolean) => {
    setRegistros(registros.map(r => 
      r.id === registroId ? { ...r, presente } : r
    ))
    toast.success(
      'Presença atualizada',
      {
        icon: <Edit className="h-4 w-4" />
      }
    )
  }

  // Obter registros para visualização organizada
  const registrosVisualizacao = registros.filter(r => {
    if (!turmaSelecionadaVis) return false
    
    const aluno = alunos.find(a => a.id === r.alunoId)
    const atividade = atividades.find(a => a.id === r.atividadeId)
    
    return aluno?.turmaId === turmaSelecionadaVis &&
           (!etapaSelecionadaVis || etapaSelecionadaVis === 'all' || atividade?.etapa.toString() === etapaSelecionadaVis)
  })

  // Agrupar por aluno
  const alunosComRegistros = alunos
    .filter(a => a.turmaId === turmaSelecionadaVis)
    .map(aluno => ({
      ...aluno,
      registros: registrosVisualizacao.filter(r => r.alunoId === aluno.id)
    }))

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Lançamento de Chamada</h1>
          <p className="text-muted-foreground">Registre a presença dos alunos nas atividades</p>
        </div>
        
        <div className="flex gap-2">
          <Dialog open={isChamadaLoteOpen} onOpenChange={setIsChamadaLoteOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="flex items-center gap-2">
                <SquaresFour className="h-4 w-4" />
                Chamada em Lote
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl">
              <DialogHeader>
                <DialogTitle>Chamada em Lote por Turma</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label>Turma</Label>
                    <Select value={turmaSelecionadaLote} onValueChange={setTurmaSelecionadaLote}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione a turma" />
                      </SelectTrigger>
                      <SelectContent>
                        {turmasDisponiveis.map(turma => (
                          <SelectItem key={turma.id} value={turma.id || `turma-${turma.nome}`}>
                            {turma.nome} (Etapa {turma.etapa})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <Label>Etapas</Label>
                    <div className="flex gap-2 mt-1">
                      {[1, 2, 3].map(etapa => (
                        <div key={etapa} className="flex items-center space-x-2">
                          <Checkbox 
                            id={`etapa-${etapa}`}
                            checked={etapasSelecionadasLote.includes(etapa)}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                setEtapasSelecionadasLote([...etapasSelecionadasLote, etapa])
                              } else {
                                setEtapasSelecionadasLote(etapasSelecionadasLote.filter(e => e !== etapa))
                              }
                            }}
                          />
                          <Label htmlFor={`etapa-${etapa}`}>Etapa {etapa}</Label>
                        </div>
                      ))}
                    </div>
                  </div>
                  
                  <div>
                    <Label>Data da Chamada</Label>
                    <Input 
                      type="date" 
                      value={dataChamadaLote}
                      onChange={(e) => setDataChamadaLote(e.target.value)}
                    />
                  </div>
                </div>

                {turmaSelecionadaLote && etapasSelecionadasLote.length > 0 && (
                  <div className="space-y-4">
                    {atividades
                      .filter(a => a.turmaId === turmaSelecionadaLote && etapasSelecionadasLote.includes(a.etapa))
                      .map(atividade => (
                        <Card key={atividade.id}>
                          <CardHeader>
                            <CardTitle className="text-lg">
                              {atividade.nome} - Etapa {atividade.etapa}
                              <Badge className="ml-2">{atividade.pontosMaximos} pts</Badge>
                            </CardTitle>
                          </CardHeader>
                          <CardContent>
                            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                              {alunos
                                .filter(a => a.turmaId === turmaSelecionadaLote)
                                .map(aluno => (
                                  <div key={aluno.id} className="flex items-center space-x-2">
                                    <Checkbox 
                                      id={`${atividade.id}-${aluno.id}`}
                                      checked={presencasLote[atividade.id]?.[aluno.id] || false}
                                      onCheckedChange={(checked) => {
                                        setPresencasLote(prev => ({
                                          ...prev,
                                          [atividade.id]: {
                                            ...prev[atividade.id],
                                            [aluno.id]: checked as boolean
                                          }
                                        }))
                                      }}
                                    />
                                    <Label htmlFor={`${atividade.id}-${aluno.id}`} className="text-sm">
                                      {aluno.nome}
                                    </Label>
                                  </div>
                                ))}
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                  </div>
                )}

                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setIsChamadaLoteOpen(false)}>
                    Cancelar
                  </Button>
                  <Button onClick={executarChamadaLote}>
                    Salvar Chamada em Lote
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={isChamadaAleatoriaOpen} onOpenChange={setIsChamadaAleatoriaOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="flex items-center gap-2">
                <Shuffle className="h-4 w-4" />
                Chamada 80% Aleatória
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Chamada 80% Aleatória</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Turma</Label>
                    <Select value={turmaSelecionadaAleatoria} onValueChange={setTurmaSelecionadaAleatoria}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione a turma" />
                      </SelectTrigger>
                      <SelectContent>
                        {turmasDisponiveis.map(turma => (
                          <SelectItem key={turma.id} value={turma.id || `turma-${turma.nome}`}>
                            {turma.nome} (Etapa {turma.etapa})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <Label>Etapa</Label>
                    <Select value={etapaSelecionadaAleatoria} onValueChange={setEtapaSelecionadaAleatoria}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione a etapa" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">Etapa 1</SelectItem>
                        <SelectItem value="2">Etapa 2</SelectItem>
                        <SelectItem value="3">Etapa 3</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <Label>Atividade</Label>
                  <Select value={atividadeSelecionadaAleatoria} onValueChange={setAtividadeSelecionadaAleatoria}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione a atividade" />
                    </SelectTrigger>
                    <SelectContent>
                      {atividades
                        .filter(a => 
                          a.turmaId === turmaSelecionadaAleatoria && 
                          a.etapa.toString() === etapaSelecionadaAleatoria
                        )
                        .map(atividade => (
                          <SelectItem key={atividade.id} value={atividade.id || `atividade-${atividade.nome}`}>
                            {atividade.nome} - Etapa {atividade.etapa} ({atividade.pontosMaximos} pts)
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Data da Chamada</Label>
                  <Input 
                    type="date" 
                    value={dataChamadaAleatoria}
                    onChange={(e) => setDataChamadaAleatoria(e.target.value)}
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setIsChamadaAleatoriaOpen(false)}>
                    Cancelar
                  </Button>
                  <Button onClick={executarChamadaAleatoria}>
                    Executar Chamada Aleatória
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={isVisualizacaoOpen} onOpenChange={setIsVisualizacaoOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="flex items-center gap-2">
                <Users className="h-4 w-4" />
                Ver Chamadas
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-6xl">
              <DialogHeader>
                <DialogTitle>Visualização Organizada de Chamadas</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Turma</Label>
                    <Select value={turmaSelecionadaVis} onValueChange={setTurmaSelecionadaVis}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione a turma" />
                      </SelectTrigger>
                      <SelectContent>
                        {turmasDisponiveis.map(turma => (
                          <SelectItem key={turma.id} value={turma.id || `turma-${turma.nome}`}>
                            {turma.nome} (Etapa {turma.etapa})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <Label>Etapa (Opcional)</Label>
                    <Select value={etapaSelecionadaVis} onValueChange={setEtapaSelecionadaVis}>
                      <SelectTrigger>
                        <SelectValue placeholder="Todas as etapas" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todas as etapas</SelectItem>
                        <SelectItem value="1">Etapa 1</SelectItem>
                        <SelectItem value="2">Etapa 2</SelectItem>
                        <SelectItem value="3">Etapa 3</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {turmaSelecionadaVis && alunosComRegistros.length > 0 && (
                  <div className="space-y-4 max-h-96 overflow-y-auto">
                    {alunosComRegistros.map(aluno => (
                      <Card key={aluno.id}>
                        <CardHeader>
                          <CardTitle className="text-lg">{aluno.nome}</CardTitle>
                        </CardHeader>
                        <CardContent>
                          {aluno.registros.length === 0 ? (
                            <p className="text-muted-foreground">Nenhuma chamada registrada</p>
                          ) : (
                            <div className="space-y-2">
                              {aluno.registros.map(registro => {
                                const atividade = atividades.find(a => a.id === registro.atividadeId)
                                return (
                                  <div key={registro.id} className="flex items-center justify-between p-2 border rounded">
                                    <div className="flex items-center gap-2">
                                      <Badge variant={registro.presente ? "default" : "destructive"}>
                                        {registro.presente ? <CheckCircle className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                                      </Badge>
                                      <span className="text-sm">
                                        {atividade?.nome} - Etapa {registro.etapa}
                                      </span>
                                      <Badge variant="outline">{registro.tipo}</Badge>
                                      <span className="text-xs text-muted-foreground">{registro.data}</span>
                                    </div>
                                    <div className="flex gap-1">
                                      <Button 
                                        size="sm" 
                                        variant="outline"
                                        onClick={() => editarPresenca(registro.id, !registro.presente)}
                                      >
                                        <Edit className="h-3 w-3" />
                                      </Button>
                                      <Button 
                                        size="sm" 
                                        variant="destructive"
                                        onClick={() => deletarRegistro(registro.id)}
                                      >
                                        <Trash className="h-3 w-3" />
                                      </Button>
                                    </div>
                                  </div>
                                )
                              })}
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={isHistoricoOpen} onOpenChange={setIsHistoricoOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="flex items-center gap-2">
                <History className="h-4 w-4" />
                Histórico
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl">
              <DialogHeader>
                <DialogTitle>Histórico de Chamadas</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 max-h-96 overflow-y-auto">
                {registros.length === 0 ? (
                  <p className="text-muted-foreground text-center py-8">Nenhuma chamada registrada</p>
                ) : (
                  registros
                    .sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime())
                    .map(registro => {
                      const aluno = alunos.find(a => a.id === registro.alunoId)
                      const atividade = atividades.find(a => a.id === registro.atividadeId)
                      const turma = turmas.find(t => t.id === aluno?.turmaId)
                      
                      return (
                        <div key={registro.id} className="flex items-center justify-between p-3 border rounded">
                          <div className="flex items-center gap-3">
                            <Badge variant={registro.presente ? "default" : "destructive"}>
                              {registro.presente ? <CheckCircle className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                            </Badge>
                            <div>
                              <p className="font-medium">{aluno?.nome}</p>
                              <p className="text-sm text-muted-foreground">
                                {turma?.nome} • {atividade?.nome} • Etapa {registro.etapa}
                              </p>
                            </div>
                            <Badge variant="outline">{registro.tipo}</Badge>
                            <span className="text-sm text-muted-foreground">{registro.data}</span>
                          </div>
                          <div className="flex gap-1">
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => editarPresenca(registro.id, !registro.presente)}
                            >
                              <Edit className="h-3 w-3" />
                            </Button>
                            <Button 
                              size="sm" 
                              variant="destructive"
                              onClick={() => deletarRegistro(registro.id)}
                            >
                              <Trash className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      )
                    })
                )}
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Tabs defaultValue="chamada-normal" className="space-y-6">
        <TabsList>
          <TabsTrigger value="chamada-normal">Chamada Normal</TabsTrigger>
        </TabsList>

        <TabsContent value="chamada-normal" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckSquare className="h-5 w-5" />
                Chamada Normal
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="atividade">Atividade</Label>
                  <Select value={atividadeSelecionada} onValueChange={setAtividadeSelecionada}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione uma atividade" />
                    </SelectTrigger>
                    <SelectContent>
                      {atividades
                        .filter(atividade => 
                          user.role === 'ADM' || 
                          user.turmasVinculadas?.includes(atividade.turmaId)
                        )
                        .map(atividade => {
                          const turma = turmas.find(t => t.id === atividade.turmaId)
                          return (
                            <SelectItem key={atividade.id} value={atividade.id || `atividade-${atividade.nome}`}>
                              {atividade.nome} - {turma?.nome} (Etapa {atividade.etapa})
                            </SelectItem>
                          )
                        })}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="data-chamada">Data da Chamada</Label>
                  <Input 
                    id="data-chamada"
                    type="date" 
                    value={dataChamadaNormal}
                    onChange={(e) => setDataChamadaNormal(e.target.value)}
                  />
                </div>
              </div>

              {atividade && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">
                      {turmaAtividade?.nome} - Etapa {atividade.etapa}
                    </Badge>
                    <Badge>
                      {atividade.pontosMaximos} pontos
                    </Badge>
                    {verificarPontosCompletos(atividade.id, parseInt(atividade.etapa)) && (
                      <Badge variant="default" className="bg-green-500">
                        ✅ Pontos Completos
                      </Badge>
                    )}
                  </div>

                  <div className="space-y-3">
                    <div className="flex gap-2">
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => {
                          const novasPresencas: Record<string, boolean> = {}
                          alunosAtividade.forEach(aluno => {
                            novasPresencas[aluno.id] = true
                          })
                          setPresencas(novasPresencas)
                        }}
                        className="flex items-center gap-1"
                      >
                        <CheckCircle className="h-3 w-3" />
                        Selecionar Todos
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => {
                          const novasPresencas: Record<string, boolean> = {}
                          alunosAtividade.forEach(aluno => {
                            novasPresencas[aluno.id] = false
                          })
                          setPresencas(novasPresencas)
                        }}
                        className="flex items-center gap-1"
                      >
                        <XCircle className="h-3 w-3" />
                        Desmarcar Todos
                      </Button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {alunosAtividade.map(aluno => (
                        <div key={aluno.id} className="flex items-center space-x-2 p-2 border rounded">
                          <Checkbox 
                            id={aluno.id}
                            checked={presencas[aluno.id] || false}
                            onCheckedChange={(checked) => {
                              setPresencas(prev => ({
                                ...prev,
                                [aluno.id]: checked as boolean
                              }))
                            }}
                          />
                          <Label htmlFor={aluno.id} className="flex-1">
                            {aluno.nome}
                          </Label>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex justify-between items-center">
                    <div className="text-sm text-muted-foreground">
                      {presencas && typeof presencas === 'object' 
                        ? Object.values(presencas).filter(Boolean).length 
                        : 0} de {alunosAtividade.length} alunos presentes
                    </div>
                    <Button 
                      onClick={salvarChamadaNormal}
                      disabled={salvando}
                      className="flex items-center gap-2"
                    >
                      {salvando ? (
                        <Clock className="h-4 w-4 animate-spin" />
                      ) : (
                        <Save className="h-4 w-4" />
                      )}
                      {salvando ? 'Salvando...' : 'Salvar Chamada'}
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}