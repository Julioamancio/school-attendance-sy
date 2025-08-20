import { useState } from 'react'
import { useKV } from '@github/spark/hooks'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Separator } from '@/components/ui/separator'
import { Calendar, CheckSquare, Users, Clock, BookOpen, Target, AlertCircle, Eye, Trash, Download, CheckCircle2, X } from '@phosphor-icons/react'
import { User } from '../../App'
import { toast } from 'sonner'

export interface Turma {
  id: string
  nome: string
  serie: string
  turno: string
  professor?: string
  ano: number
  cor: string
  totalAlunos: number
}

export interface Aluno {
  id: string
  nome: string
  turma: string
  matricula: string
  email?: string
}

export interface Atividade {
  id: string
  nome: string
  tipo: 'COMUM' | 'PARTICIPACAO'
  turma: string
  etapa: 1 | 2 | 3
  pontos: number
  dataInicial?: string
  dataFinal?: string
  diasSemana?: string[]
  aulasPrevisas?: number
}

interface Chamada {
  id: string
  turma: string
  atividade: string
  data: string
  alunos: {
    [alunoId: string]: {
      presente: boolean
      pontos: number
    }
  }
  criado: string
  editado?: string
}

interface ChamadaPageProps {
  user: User
}

export function ChamadaPage({ user }: ChamadaPageProps) {
  const [turmas] = useKV<Turma[]>('turmas', [])
  const [alunos] = useKV<Aluno[]>('alunos', [])
  const [atividades] = useKV<Atividade[]>('atividades', [])
  const [chamadas, setChamadas] = useKV<Chamada[]>('chamadas', [])
  
  const [turmaSelected, setTurmaSelected] = useState('')
  const [atividadeSelected, setAtividadeSelected] = useState('')
  const [dataChamada, setDataChamada] = useState(new Date().toISOString().split('T')[0])
  const [etapaLote, setEtapaLote] = useState<1 | 2 | 3>(1)
  const [dataInicioLote, setDataInicioLote] = useState('')
  const [dataFimLote, setDataFimLote] = useState('')
  const [presencas, setPresencas] = useState<{ [alunoId: string]: boolean }>({})
  const [loading, setLoading] = useState(false)
  const [todosSelecionados, setTodosSelecionados] = useState(false)
  const [chamadaVisualizacao, setChamadaVisualizacao] = useState<Chamada | null>(null)

  // Filtros para professor
  const turmasDisponiveis = user.role === 'ADM' 
    ? turmas 
    : turmas.filter(t => user.turmasVinculadas?.includes(t.id))

  const alunosTurma = turmaSelected 
    ? alunos.filter(a => a.turma === turmaSelected)
    : []

  const atividadesTurma = turmaSelected
    ? atividades.filter(a => a.turma === turmaSelected)
    : []

  const chamadasTurma = turmaSelected
    ? chamadas.filter(c => c.turma === turmaSelected)
    : []

  // Inicializar presenças quando alunos mudarem
  useState(() => {
    const novasPresencas: { [alunoId: string]: boolean } = {}
    alunosTurma.forEach(aluno => {
      novasPresencas[aluno.id] = presencas[aluno.id] || false
    })
    setPresencas(novasPresencas)
  }, [alunosTurma])

  const handlePresencaChange = (alunoId: string, presente: boolean) => {
    setPresencas(prev => ({
      ...prev,
      [alunoId]: presente
    }))
  }

  const handleSelecionarTodos = () => {
    const novoEstado = !todosSelecionados
    setTodosSelecionados(novoEstado)
    
    const novasPresencas: { [alunoId: string]: boolean } = {}
    alunosTurma.forEach(aluno => {
      novasPresencas[aluno.id] = novoEstado
    })
    setPresencas(novasPresencas)
  }

  const salvarChamada = async () => {
    if (!turmaSelected || !atividadeSelected || !dataChamada) {
      toast.error('Preencha todos os campos obrigatórios')
      return
    }

    const atividade = atividades.find(a => a.id === atividadeSelected)
    if (!atividade) {
      toast.error('Atividade não encontrada')
      return
    }

    // Verificar se já existe chamada para esta data e atividade
    const chamadaExistente = chamadas.find(c => 
      c.turma === turmaSelected && 
      c.atividade === atividadeSelected && 
      c.data === dataChamada
    )

    if (chamadaExistente) {
      toast.error('Já existe chamada para esta data e atividade')
      return
    }

    setLoading(true)

    try {
      const pontosPorPresenca = atividade.tipo === 'PARTICIPACAO' && atividade.aulasPrevisas 
        ? atividade.pontos / atividade.aulasPrevisas
        : atividade.pontos

      const alunosPresenca: { [alunoId: string]: { presente: boolean; pontos: number } } = {}
      
      alunosTurma.forEach(aluno => {
        const presente = presencas[aluno.id] || false
        alunosPresenca[aluno.id] = {
          presente,
          pontos: presente ? pontosPorPresenca : 0
        }
      })

      const novaChamada: Chamada = {
        id: Date.now().toString(),
        turma: turmaSelected,
        atividade: atividadeSelected,
        data: dataChamada,
        alunos: alunosPresenca,
        criado: new Date().toISOString()
      }

      setChamadas(prev => [...prev, novaChamada])
      
      // Limpar formulário
      setPresencas({})
      setTodosSelecionados(false)
      
      toast.success(`Chamada salva com sucesso! ${Object.values(alunosPresenca).filter(a => a.presente).length} presentes`)
    } catch (error) {
      console.error('Erro ao salvar chamada:', error)
      toast.error('Erro ao salvar chamada')
    } finally {
      setLoading(false)
    }
  }

  const executarChamadaLote = async () => {
    if (!turmaSelected || !atividadeSelected || !dataInicioLote || !dataFimLote) {
      toast.error('Preencha todos os campos para chamada em lote')
      return
    }

    const atividade = atividades.find(a => a.id === atividadeSelected)
    if (!atividade) {
      toast.error('Atividade não encontrada')
      return
    }

    if (atividade.etapa !== etapaLote) {
      toast.error('A etapa selecionada não corresponde à etapa da atividade')
      return
    }

    setLoading(true)

    try {
      const dataInicio = new Date(dataInicioLote)
      const dataFim = new Date(dataFimLote)
      const diasParaChamada: string[] = []

      // Gerar todas as datas entre início e fim
      for (let data = new Date(dataInicio); data <= dataFim; data.setDate(data.getDate() + 1)) {
        diasParaChamada.push(data.toISOString().split('T')[0])
      }

      const pontosPorPresenca = atividade.tipo === 'PARTICIPACAO' && diasParaChamada.length 
        ? atividade.pontos / diasParaChamada.length
        : atividade.pontos / diasParaChamada.length

      let chamadasCriadas = 0

      for (const dia of diasParaChamada) {
        // Verificar se já existe chamada para este dia
        const chamadaExistente = chamadas.find(c => 
          c.turma === turmaSelected && 
          c.atividade === atividadeSelected && 
          c.data === dia
        )

        if (chamadaExistente) continue

        const alunosPresenca: { [alunoId: string]: { presente: boolean; pontos: number } } = {}
        
        // Todos presentes no lote
        alunosTurma.forEach(aluno => {
          alunosPresenca[aluno.id] = {
            presente: true,
            pontos: pontosPorPresenca
          }
        })

        const novaChamada: Chamada = {
          id: `${Date.now()}-${dia}`,
          turma: turmaSelected,
          atividade: atividadeSelected,
          data: dia,
          alunos: alunosPresenca,
          criado: new Date().toISOString()
        }

        setChamadas(prev => [...prev, novaChamada])
        chamadasCriadas++
      }

      toast.success(`Chamada em lote executada! ${chamadasCriadas} chamadas criadas`)
      
      // Limpar campos
      setDataInicioLote('')
      setDataFimLote('')
      
    } catch (error) {
      console.error('Erro ao executar chamada em lote:', error)
      toast.error('Erro ao executar chamada em lote')
    } finally {
      setLoading(false)
    }
  }

  const executarChamada80Porcento = async () => {
    if (!turmaSelected || !atividadeSelected || !dataChamada) {
      toast.error('Preencha todos os campos para chamada 80%')
      return
    }

    const atividade = atividades.find(a => a.id === atividadeSelected)
    if (!atividade) {
      toast.error('Atividade não encontrada')
      return
    }

    // Verificar se já existe chamada para esta data
    const chamadaExistente = chamadas.find(c => 
      c.turma === turmaSelected && 
      c.atividade === atividadeSelected && 
      c.data === dataChamada
    )

    if (chamadaExistente) {
      toast.error('Já existe chamada para esta data')
      return
    }

    setLoading(true)

    try {
      // Selecionar 80% dos alunos aleatoriamente
      const totalAlunos = alunosTurma.length
      const alunosPresentes = Math.ceil(totalAlunos * 0.8)
      
      // Embaralhar alunos e pegar os primeiros 80%
      const alunosEmbaralhados = [...alunosTurma].sort(() => Math.random() - 0.5)
      const alunosPresentesIds = alunosEmbaralhados.slice(0, alunosPresentes).map(a => a.id)

      const pontosPorPresenca = atividade.tipo === 'PARTICIPACAO' && atividade.aulasPrevisas 
        ? atividade.pontos / atividade.aulasPrevisas
        : atividade.pontos

      const alunosPresenca: { [alunoId: string]: { presente: boolean; pontos: number } } = {}
      
      alunosTurma.forEach(aluno => {
        const presente = alunosPresentesIds.includes(aluno.id)
        alunosPresenca[aluno.id] = {
          presente,
          pontos: presente ? pontosPorPresenca : 0
        }
      })

      const novaChamada: Chamada = {
        id: Date.now().toString(),
        turma: turmaSelected,
        atividade: atividadeSelected,
        data: dataChamada,
        alunos: alunosPresenca,
        criado: new Date().toISOString()
      }

      setChamadas(prev => [...prev, novaChamada])
      
      toast.success(`Chamada 80% criada! ${alunosPresentes} de ${totalAlunos} alunos marcados como presentes`)
      
    } catch (error) {
      console.error('Erro ao criar chamada 80%:', error)
      toast.error('Erro ao criar chamada 80%')
    } finally {
      setLoading(false)
    }
  }

  const deletarChamada = async (chamadaId: string) => {
    setChamadas(prev => prev.filter(c => c.id !== chamadaId))
    toast.success('Chamada deletada com sucesso')
  }

  const exportarChamadasExcel = () => {
    if (chamadasTurma.length === 0) {
      toast.error('Nenhuma chamada para exportar')
      return
    }

    // Implementação básica de exportação
    const dados = chamadasTurma.map(chamada => {
      const atividade = atividades.find(a => a.id === chamada.atividade)
      const turma = turmas.find(t => t.id === chamada.turma)
      const totalPresentes = Object.values(chamada.alunos).filter(a => a.presente).length
      
      return {
        Data: chamada.data,
        Turma: turma?.nome || 'N/A',
        Atividade: atividade?.nome || 'N/A',
        'Total Presentes': totalPresentes,
        'Total Alunos': Object.keys(chamada.alunos).length
      }
    })

    console.log('Dados para exportar:', dados)
    toast.success('Dados preparados para exportação (ver console)')
  }

  const turmaInfo = turmas.find(t => t.id === turmaSelected)
  const atividadeInfo = atividades.find(a => a.id === atividadeSelected)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Lançamento de Chamada</h1>
          <p className="text-muted-foreground">Gerencie a presença dos alunos e calcule pontuações</p>
        </div>
        {chamadasTurma.length > 0 && (
          <Button
            onClick={exportarChamadasExcel}
            variant="outline"
            className="gap-2"
          >
            <Download size={16} />
            Exportar Chamadas
          </Button>
        )}
      </div>

      <Tabs defaultValue="chamada" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="chamada">Chamada Normal</TabsTrigger>
          <TabsTrigger value="lote">Chamada em Lote</TabsTrigger>
          <TabsTrigger value="aleatorio">Chamada 80%</TabsTrigger>
          <TabsTrigger value="historico">Histórico</TabsTrigger>
        </TabsList>

        <TabsContent value="chamada" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckSquare className="w-5 h-5" />
                Chamada Normal
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="turma-select">Turma *</Label>
                  <Select 
                    value={turmaSelected} 
                    onValueChange={setTurmaSelected}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione uma turma" />
                    </SelectTrigger>
                    <SelectContent>
                      {turmasDisponiveis.map((turma) => (
                        <SelectItem key={turma.id} value={turma.id}>
                          {turma.nome} - {turma.serie} ({turma.turno})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="atividade-select">Atividade *</Label>
                  <Select 
                    value={atividadeSelected} 
                    onValueChange={setAtividadeSelected}
                    disabled={!turmaSelected}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione uma atividade" />
                    </SelectTrigger>
                    <SelectContent>
                      {atividadesTurma.map((atividade) => (
                        <SelectItem key={atividade.id} value={atividade.id}>
                          {atividade.nome} - Etapa {atividade.etapa} ({atividade.tipo})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="data-chamada">Data da Chamada *</Label>
                  <Input
                    id="data-chamada"
                    type="date"
                    value={dataChamada}
                    onChange={(e) => setDataChamada(e.target.value)}
                  />
                </div>
              </div>

              {turmaInfo && atividadeInfo && (
                <div className="bg-muted/50 p-4 rounded-lg space-y-2">
                  <div className="flex items-center gap-4 text-sm">
                    <span><strong>Turma:</strong> {turmaInfo.nome}</span>
                    <span><strong>Atividade:</strong> {atividadeInfo.nome}</span>
                    <span><strong>Etapa:</strong> {atividadeInfo.etapa}</span>
                    <span><strong>Pontos:</strong> {atividadeInfo.pontos}</span>
                  </div>
                </div>
              )}

              {alunosTurma.length > 0 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label className="text-base font-medium">Lista de Alunos ({alunosTurma.length})</Label>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleSelecionarTodos}
                      className="gap-2"
                    >
                      {todosSelecionados ? <X size={16} /> : <CheckCircle2 size={16} />}
                      {todosSelecionados ? 'Desmarcar Todos' : 'Marcar Todos'}
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-96 overflow-y-auto">
                    {alunosTurma.map((aluno) => (
                      <div
                        key={aluno.id}
                        className="flex items-center space-x-3 p-3 bg-card border rounded-lg hover:bg-muted/50 transition-colors"
                      >
                        <Checkbox
                          id={`aluno-${aluno.id}`}
                          checked={presencas[aluno.id] || false}
                          onCheckedChange={(checked) => 
                            handlePresencaChange(aluno.id, checked as boolean)
                          }
                        />
                        <label
                          htmlFor={`aluno-${aluno.id}`}
                          className="flex-1 text-sm font-medium cursor-pointer"
                        >
                          {aluno.nome}
                        </label>
                        {presencas[aluno.id] && (
                          <Badge variant="default" className="text-xs">
                            Presente
                          </Badge>
                        )}
                      </div>
                    ))}
                  </div>

                  <Separator />

                  <div className="flex items-center justify-between pt-2">
                    <div className="text-sm text-muted-foreground">
                      {Object.values(presencas).filter(Boolean).length} de {alunosTurma.length} alunos presentes
                    </div>
                    <Button
                      onClick={salvarChamada}
                      disabled={loading || !turmaSelected || !atividadeSelected}
                      className="gap-2"
                    >
                      {loading ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          Salvando...
                        </>
                      ) : (
                        <>
                          <CheckSquare size={16} />
                          Salvar Chamada
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="lote" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="w-5 h-5" />
                Chamada em Lote
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="turma-lote">Turma *</Label>
                  <Select 
                    value={turmaSelected} 
                    onValueChange={setTurmaSelected}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione uma turma" />
                    </SelectTrigger>
                    <SelectContent>
                      {turmasDisponiveis.map((turma) => (
                        <SelectItem key={turma.id} value={turma.id}>
                          {turma.nome} - {turma.serie}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="atividade-lote">Atividade *</Label>
                  <Select 
                    value={atividadeSelected} 
                    onValueChange={setAtividadeSelected}
                    disabled={!turmaSelected}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione uma atividade" />
                    </SelectTrigger>
                    <SelectContent>
                      {atividadesTurma.map((atividade) => (
                        <SelectItem key={atividade.id} value={atividade.id}>
                          {atividade.nome} - Etapa {atividade.etapa}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="etapa-lote">Etapa *</Label>
                  <Select 
                    value={etapaLote.toString()} 
                    onValueChange={(value) => setEtapaLote(Number(value) as 1 | 2 | 3)}
                  >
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

                <div className="space-y-2">
                  <Label htmlFor="data-inicio-lote">Data Início *</Label>
                  <Input
                    id="data-inicio-lote"
                    type="date"
                    value={dataInicioLote}
                    onChange={(e) => setDataInicioLote(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="data-fim-lote">Data Fim *</Label>
                  <Input
                    id="data-fim-lote"
                    type="date"
                    value={dataFimLote}
                    onChange={(e) => setDataFimLote(e.target.value)}
                  />
                </div>
              </div>

              <Button
                onClick={executarChamadaLote}
                disabled={loading || !turmaSelected || !atividadeSelected || !dataInicioLote || !dataFimLote}
                className="w-full gap-2"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Executando Lote...
                  </>
                ) : (
                  <>
                    <Calendar size={16} />
                    Executar Chamada em Lote
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="aleatorio" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="w-5 h-5" />
                Chamada 80% Aleatória
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-amber-50 border border-amber-200 p-4 rounded-lg">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-5 h-5 text-amber-600 mt-0.5" />
                  <div className="text-sm text-amber-800">
                    <p className="font-medium">Chamada Aleatória 80%</p>
                    <p>Esta função marca automaticamente 80% dos alunos como presentes de forma aleatória.</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="turma-80">Turma *</Label>
                  <Select 
                    value={turmaSelected} 
                    onValueChange={setTurmaSelected}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione uma turma" />
                    </SelectTrigger>
                    <SelectContent>
                      {turmasDisponiveis.map((turma) => (
                        <SelectItem key={turma.id} value={turma.id}>
                          {turma.nome} - {turma.serie}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="atividade-80">Atividade *</Label>
                  <Select 
                    value={atividadeSelected} 
                    onValueChange={setAtividadeSelected}
                    disabled={!turmaSelected}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione uma atividade" />
                    </SelectTrigger>
                    <SelectContent>
                      {atividadesTurma.map((atividade) => (
                        <SelectItem key={atividade.id} value={atividade.id}>
                          {atividade.nome} - Etapa {atividade.etapa}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="data-80">Data da Chamada *</Label>
                  <Input
                    id="data-80"
                    type="date"
                    value={dataChamada}
                    onChange={(e) => setDataChamada(e.target.value)}
                  />
                </div>
              </div>

              {alunosTurma.length > 0 && (
                <div className="bg-muted/50 p-4 rounded-lg">
                  <p className="text-sm text-muted-foreground">
                    <strong>Alunos na turma:</strong> {alunosTurma.length} •
                    <strong> Serão marcados como presentes:</strong> {Math.ceil(alunosTurma.length * 0.8)} alunos (80%)
                  </p>
                </div>
              )}

              <Button
                onClick={executarChamada80Porcento}
                disabled={loading || !turmaSelected || !atividadeSelected || !dataChamada}
                className="w-full gap-2"
                variant="secondary"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Gerando Chamada...
                  </>
                ) : (
                  <>
                    <Target size={16} />
                    Gerar Chamada 80% Aleatória
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="historico" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-5 h-5" />
                Histórico de Chamadas
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!turmaSelected ? (
                <div className="text-center py-8">
                  <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-medium mb-2">Selecione uma turma</h3>
                  <p className="text-muted-foreground">
                    Escolha uma turma para ver o histórico de chamadas
                  </p>
                  <div className="mt-4">
                    <Select 
                      value={turmaSelected} 
                      onValueChange={setTurmaSelected}
                    >
                      <SelectTrigger className="w-64 mx-auto">
                        <SelectValue placeholder="Selecione uma turma" />
                      </SelectTrigger>
                      <SelectContent>
                        {turmasDisponiveis.map((turma) => (
                          <SelectItem key={turma.id} value={turma.id}>
                            {turma.nome} - {turma.serie}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              ) : chamadasTurma.length === 0 ? (
                <div className="text-center py-8">
                  <Calendar className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-medium mb-2">Nenhuma chamada encontrada</h3>
                  <p className="text-muted-foreground">
                    Esta turma ainda não possui chamadas registradas
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-medium">
                      Chamadas de {turmas.find(t => t.id === turmaSelected)?.nome}
                    </h3>
                    <Badge variant="secondary">
                      {chamadasTurma.length} chamada{chamadasTurma.length !== 1 ? 's' : ''}
                    </Badge>
                  </div>

                  <div className="grid gap-4">
                    {chamadasTurma.map((chamada) => {
                      const atividade = atividades.find(a => a.id === chamada.atividade)
                      const totalPresentes = Object.values(chamada.alunos).filter(a => a.presente).length
                      const totalAlunos = Object.keys(chamada.alunos).length

                      return (
                        <Card key={chamada.id} className="hover:shadow-md transition-shadow">
                          <CardContent className="p-4">
                            <div className="flex items-center justify-between">
                              <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                  <h4 className="font-medium">{atividade?.nome || 'Atividade não encontrada'}</h4>
                                  <Badge variant="outline">Etapa {atividade?.etapa}</Badge>
                                </div>
                                <p className="text-sm text-muted-foreground">
                                  {new Date(chamada.data).toLocaleDateString('pt-BR')}
                                </p>
                                <p className="text-sm">
                                  <strong>{totalPresentes}</strong> de <strong>{totalAlunos}</strong> alunos presentes
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setChamadaVisualizacao(chamada)}
                                  className="gap-2"
                                >
                                  <Eye size={16} />
                                  Ver
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => deletarChamada(chamada.id)}
                                  className="gap-2 text-destructive hover:text-destructive"
                                >
                                  <Trash size={16} />
                                  Deletar
                                </Button>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      )
                    })}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {chamadaVisualizacao && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Detalhes da Chamada</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setChamadaVisualizacao(null)}
                  >
                    <X size={16} />
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <span className="font-medium">Data:</span>
                      <p>{new Date(chamadaVisualizacao.data).toLocaleDateString('pt-BR')}</p>
                    </div>
                    <div>
                      <span className="font-medium">Atividade:</span>
                      <p>{atividades.find(a => a.id === chamadaVisualizacao.atividade)?.nome}</p>
                    </div>
                    <div>
                      <span className="font-medium">Presentes:</span>
                      <p>{Object.values(chamadaVisualizacao.alunos).filter(a => a.presente).length}</p>
                    </div>
                    <div>
                      <span className="font-medium">Total:</span>
                      <p>{Object.keys(chamadaVisualizacao.alunos).length}</p>
                    </div>
                  </div>

                  <Separator />

                  <div className="space-y-2">
                    <h4 className="font-medium">Lista de Alunos</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-64 overflow-y-auto">
                      {Object.entries(chamadaVisualizacao.alunos).map(([alunoId, dadosAluno]) => {
                        const aluno = alunos.find(a => a.id === alunoId)
                        return (
                          <div key={alunoId} className="flex items-center justify-between p-2 bg-muted/50 rounded">
                            <span className="text-sm">{aluno?.nome || 'Aluno não encontrado'}</span>
                            <Badge variant={dadosAluno.presente ? 'default' : 'secondary'}>
                              {dadosAluno.presente ? 'Presente' : 'Ausente'}
                            </Badge>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {!turmaSelected && (
        <Card>
          <CardContent className="text-center py-8">
            <BookOpen className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">Selecione uma turma para começar</h3>
            <p className="text-muted-foreground">
              Escolha uma turma para fazer chamadas e gerenciar presenças
            </p>
          </CardContent>
        </Card>
      )}

      {turmaSelected && atividadesTurma.length === 0 && (
        <Card>
          <CardContent className="text-center py-8">
            <Calendar className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">Nenhuma atividade encontrada</h3>
            <p className="text-muted-foreground">
              Esta turma não possui atividades cadastradas
            </p>
          </CardContent>
        </Card>
      )}

      {turmaSelected && alunosTurma.length === 0 && (
        <Card>
          <CardContent className="text-center py-8">
            <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">Nenhum aluno encontrado</h3>
            <p className="text-muted-foreground">
              Esta turma não possui alunos cadastrados
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}