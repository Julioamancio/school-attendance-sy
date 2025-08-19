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

interface PresencaAluno {
  alunoId: string
  presente: boolean
  pontos: number
}

export function ChamadaPage({ user }: ChamadaPageProps) {
  const [turmas] = useKV<Turma[]>('turmas', [])
  const [alunos] = useKV<Aluno[]>('alunos', [])
  const [atividades] = useKV<Atividade[]>('atividades', [])
  const [chamadas, setChamadas] = useKV<Chamada[]>('chamadas', [])
  
  const [turmaSelected, setTurmaSelected] = useState<string>('')
  const [atividadeSelected, setAtividadeSelected] = useState<string>('')
  const [presencas, setPresencas] = useState<Record<string, boolean>>({})
  const [dataChamada, setDataChamada] = useState(new Date().toISOString().split('T')[0])
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState('normal')
  
  // Estados para chamada em lote
  const [etapaLote, setEtapaLote] = useState<number>(1)
  const [dataInicioLote, setDataInicioLote] = useState('')
  const [dataFimLote, setDataFimLote] = useState('')
  const [atividadeLote, setAtividadeLote] = useState('')
  
  // Estados para chamada 80%
  const [etapa80, setEtapa80] = useState<number>(1)
  const [periodo80, setPeriodo80] = useState('')
  const [turma80, setTurma80] = useState('')
  const [atividade80, setAtividade80] = useState('')

  // Filtrar turmas baseado no perfil do usuário
  const turmasDisponiveis = user.role === 'ADM' 
    ? turmas 
    : turmas.filter(t => user.turmasVinculadas?.includes(t.id))

  // Filtrar alunos da turma selecionada
  const alunosTurma = alunos.filter(a => a.turmaId === turmaSelected)

  // Filtrar atividades da turma selecionada
  const atividadesTurma = atividades.filter(a => a.turmaId === turmaSelected)

  const atividade = atividades.find(a => a.id === atividadeSelected)

  // Verificar se já existe chamada para esta atividade e data
  const chamadaExiste = chamadas.some(c => 
    c.atividadeId === atividadeSelected && 
    c.data === dataChamada
  )

  // Buscar chamada existente
  const chamadaExistente = chamadas.find(c => 
    c.atividadeId === atividadeSelected && 
    c.data === dataChamada
  )

  // Carregar presenças existentes
  useEffect(() => {
    if (chamadaExistente) {
      setPresencas(chamadaExistente.presencas)
    } else {
      setPresencas({})
    }
  }, [chamadaExistente])

  const togglePresenca = (alunoId: string) => {
    setPresencas(prev => ({
      ...prev,
      [alunoId]: !prev[alunoId]
    }))
  }

  const selecionarTodos = () => {
    const novasPresencas: Record<string, boolean> = {}
    alunosTurma.forEach(aluno => {
      novasPresencas[aluno.id] = true
    })
    setPresencas(novasPresencas)
  }

  const desselecionarTodos = () => {
    const novasPresencas: Record<string, boolean> = {}
    alunosTurma.forEach(aluno => {
      novasPresencas[aluno.id] = false
    })
    setPresencas(novasPresencas)
  }

  const calcularPontos = (presente: boolean): number => {
    if (!atividade || !presente) return 0
    
    if (atividade.tipo === 'Participação') {
      // Para atividades de participação, pontos são calculados automaticamente
      return atividade.valorTotal / atividade.quantidadeAulas
    }
    
    return 0 // Para atividades comuns, pontos são dados manualmente
  }

  const salvarChamada = async () => {
    if (!turmaSelected || !atividadeSelected || !atividade) {
      toast.error('Selecione uma turma e atividade')
      return
    }

    setLoading(true)
    try {
      const pontosAtribuidos: Record<string, number> = {}
      
      // Calcular pontos para cada aluno
      Object.entries(presencas).forEach(([alunoId, presente]) => {
        pontosAtribuidos[alunoId] = calcularPontos(presente)
      })

      const novaChamada: Chamada = {
        id: Date.now().toString(),
        atividadeId: atividadeSelected,
        turmaId: turmaSelected,
        data: dataChamada,
        presencas,
        pontosAtribuidos,
        etapa: atividade.etapa,
        tipo: 'normal',
        createdAt: new Date().toISOString(),
        createdBy: user.id
      }

      if (chamadaExistente) {
        // Atualizar chamada existente
        const chamadasAtualizadas = chamadas.map(c => 
          c.id === chamadaExistente.id ? { ...novaChamada, id: chamadaExistente.id } : c
        )
        await setChamadas(chamadasAtualizadas)
        toast.success('Chamada atualizada com sucesso!')
      } else {
        // Criar nova chamada
        await setChamadas(prev => [...prev, novaChamada])
        toast.success('Chamada registrada com sucesso!')
      }

      // Limpar seleções
      setPresencas({})
    } catch (error) {
      toast.error('Erro ao salvar chamada')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const executarChamadaLote = async () => {
    if (!atividadeLote || !dataInicioLote || !dataFimLote) {
      toast.error('Preencha todos os campos para chamada em lote')
      return
    }

    const atividade = atividades.find(a => a.id === atividadeLote)
    if (!atividade || atividade.etapa !== etapaLote) {
      toast.error('Atividade não encontrada para a etapa selecionada')
      return
    }

    setLoading(true)
    try {
      const diasSemana = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']
      const diaIndex = diasSemana.indexOf(atividade.diaSemana.toLowerCase())
      
      if (diaIndex === -1) {
        toast.error('Dia da semana inválido na atividade')
        return
      }

      const dataInicio = new Date(dataInicioLote)
      const dataFim = new Date(dataFimLote)
      const diasChamada: string[] = []

      // Gerar datas baseadas no dia da semana
      for (let data = new Date(dataInicio); data <= dataFim; data.setDate(data.getDate() + 1)) {
        if (data.getDay() === diaIndex) {
          diasChamada.push(data.toISOString().split('T')[0])
        }
      }

      if (diasChamada.length === 0) {
        toast.error('Nenhuma data encontrada para o dia da semana selecionado')
        return
      }

      const alunosAtividade = alunos.filter(a => a.turmaId === atividade.turmaId)
      const novasChamadas: Chamada[] = []

      // Criar chamada para cada data
      diasChamada.forEach(data => {
        const presencasCompletas: Record<string, boolean> = {}
        const pontosAtribuidos: Record<string, number> = {}

        alunosAtividade.forEach(aluno => {
          presencasCompletas[aluno.id] = true // Todos presentes no lote
          pontosAtribuidos[aluno.id] = calcularPontos(true)
        })

        const chamada: Chamada = {
          id: `${Date.now()}-${data}`,
          atividadeId: atividade.id,
          turmaId: atividade.turmaId,
          data,
          presencas: presencasCompletas,
          pontosAtribuidos,
          etapa: atividade.etapa,
          tipo: 'lote',
          createdAt: new Date().toISOString(),
          createdBy: user.id
        }

        novasChamadas.push(chamada)
      })

      await setChamadas(prev => [...prev, ...novasChamadas])
      toast.success(`Chamada em lote executada! ${novasChamadas.length} chamadas criadas`)

      // Limpar campos
      setEtapaLote(1)
      setDataInicioLote('')
      setDataFimLote('')
      setAtividadeLote('')
    } catch (error) {
      toast.error('Erro ao executar chamada em lote')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const executarChamada80Porcento = async () => {
    if (!turma80 || !atividade80 || !periodo80) {
      toast.error('Preencha todos os campos para chamada 80%')
      return
    }

    const atividade = atividades.find(a => a.id === atividade80)
    if (!atividade || atividade.etapa !== etapa80) {
      toast.error('Atividade não encontrada para a etapa selecionada')
      return
    }

    setLoading(true)
    try {
      const alunosAtividade = alunos.filter(a => a.turmaId === turma80)
      const totalAlunos = alunosAtividade.length
      const alunosPresentes = Math.floor(totalAlunos * 0.8)

      // Verificar alunos que já foram sorteados recentemente
      const chamadasRecentes = chamadas.filter(c => 
        c.turmaId === turma80 && 
        c.tipo === '80%' &&
        new Date(c.createdAt) >= new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // Últimos 7 dias
      )

      const alunosSorteadosRecentemente = new Set<string>()
      chamadasRecentes.forEach(c => {
        Object.entries(c.presencas).forEach(([alunoId, presente]) => {
          if (!presente) alunosSorteadosRecentemente.add(alunoId) // Alunos que faltaram recentemente
        })
      })

      // Priorizar alunos que não foram sorteados recentemente para faltar
      const alunosDisponiveis = alunosAtividade.filter(a => !alunosSorteadosRecentemente.has(a.id))
      const alunosParaSortear = alunosDisponiveis.length >= (totalAlunos - alunosPresentes) 
        ? alunosDisponiveis 
        : alunosAtividade

      // Sortear alunos para faltar
      const alunosEmbaralhados = [...alunosParaSortear].sort(() => Math.random() - 0.5)
      const alunosFaltosos = alunosEmbaralhados.slice(0, totalAlunos - alunosPresentes)

      const presencas80: Record<string, boolean> = {}
      const pontosAtribuidos: Record<string, number> = {}

      alunosAtividade.forEach(aluno => {
        const presente = !alunosFaltosos.some(f => f.id === aluno.id)
        presencas80[aluno.id] = presente
        pontosAtribuidos[aluno.id] = calcularPontos(presente)
      })

      const chamada80: Chamada = {
        id: `80-${Date.now()}`,
        atividadeId: atividade.id,
        turmaId: turma80,
        data: new Date().toISOString().split('T')[0],
        presencas: presencas80,
        pontosAtribuidos,
        etapa: atividade.etapa,
        tipo: '80%',
        createdAt: new Date().toISOString(),
        createdBy: user.id
      }

      await setChamadas(prev => [...prev, chamada80])
      toast.success(`Chamada 80% executada! ${alunosPresentes} de ${totalAlunos} alunos presentes`)

      // Limpar campos
      setEtapa80(1)
      setPeriodo80('')
      setTurma80('')
      setAtividade80('')
    } catch (error) {
      toast.error('Erro ao executar chamada 80%')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const deletarChamada = async (chamadaId: string) => {
    try {
      const chamadasAtualizadas = chamadas.filter(c => c.id !== chamadaId)
      await setChamadas(chamadasAtualizadas)
      toast.success('Chamada excluída com sucesso')
    } catch (error) {
      toast.error('Erro ao excluir chamada')
      console.error(error)
    }
  }

  const chamadaExibicao = chamadas.filter(c => 
    turmaSelected === '' || turmaSelected === 'todas' ? true : c.turmaId === turmaSelected
  ).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Chamada</h1>
          <p className="text-muted-foreground">Registre a presença dos alunos</p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="normal">
            <CheckSquare className="w-4 h-4 mr-2" />
            Chamada Normal
          </TabsTrigger>
          <TabsTrigger value="lote">
            <SquaresFour className="w-4 h-4 mr-2" />
            Chamada em Lote
          </TabsTrigger>
          <TabsTrigger value="80">
            <Shuffle className="w-4 h-4 mr-2" />
            Chamada 80%
          </TabsTrigger>
          <TabsTrigger value="historico">
            <History className="w-4 h-4 mr-2" />
            Histórico
          </TabsTrigger>
        </TabsList>

        <TabsContent value="normal">
          <div className="grid gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckSquare className="w-5 h-5" />
                  Chamada Normal
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="turma-select">Turma</Label>
                    <Select value={turmaSelected} onValueChange={setTurmaSelected}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione uma turma" />
                      </SelectTrigger>
                      <SelectContent>
                        {turmasDisponiveis.map(turma => (
                          <SelectItem key={turma.id} value={turma.id}>
                            {turma.nome} - {turma.periodo}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="atividade-select">Atividade</Label>
                    <Select value={atividadeSelected} onValueChange={setAtividadeSelected}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione uma atividade" />
                      </SelectTrigger>
                      <SelectContent>
                        {atividadesTurma.map(atividade => (
                          <SelectItem key={atividade.id} value={atividade.id}>
                            {atividade.nome} - Etapa {atividade.etapa}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="data-chamada">Data da Chamada</Label>
                    <Input
                      type="date"
                      value={dataChamada}
                      onChange={(e) => setDataChamada(e.target.value)}
                    />
                  </div>
                </div>

                {atividade && (
                  <div className="p-4 bg-muted rounded-lg">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <span className="font-medium">Tipo:</span> {atividade.tipo}
                      </div>
                      <div>
                        <span className="font-medium">Valor Total:</span> {atividade.valorTotal} pts
                      </div>
                      <div>
                        <span className="font-medium">Etapa:</span> {atividade.etapa}
                      </div>
                      <div>
                        <span className="font-medium">Aulas:</span> {atividade.quantidadeAulas}
                      </div>
                    </div>
                  </div>
                )}

                {chamadaExiste && (
                  <div className="p-4 bg-accent/10 border border-accent rounded-lg">
                    <p className="text-accent-foreground font-medium">
                      Chamada já registrada para esta data. Você pode editar as presenças abaixo.
                    </p>
                  </div>
                )}

                {turmaSelected && atividadeSelected && alunosTurma.length > 0 && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-semibold">Alunos - {alunosTurma.length}</h3>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={selecionarTodos}>
                          <CheckCircle className="w-4 h-4 mr-2" />
                          Todos Presentes
                        </Button>
                        <Button variant="outline" size="sm" onClick={desselecionarTodos}>
                          <XCircle className="w-4 h-4 mr-2" />
                          Todos Ausentes
                        </Button>
                      </div>
                    </div>

                    <div className="grid gap-3">
                      {alunosTurma.map(aluno => (
                        <div key={aluno.id} className="flex items-center justify-between p-3 border rounded-lg">
                          <div className="flex items-center space-x-3">
                            <Checkbox
                              checked={presencas[aluno.id] || false}
                              onCheckedChange={() => togglePresenca(aluno.id)}
                            />
                            <div>
                              <p className="font-medium">{aluno.nome}</p>
                              <p className="text-sm text-muted-foreground">{aluno.email}</p>
                            </div>
                          </div>
                          <Badge variant={presencas[aluno.id] ? "default" : "secondary"}>
                            {presencas[aluno.id] ? 'Presente' : 'Ausente'}
                          </Badge>
                        </div>
                      ))}
                    </div>

                    <div className="flex justify-end">
                      <Button 
                        onClick={salvarChamada} 
                        disabled={loading || !turmaSelected || !atividadeSelected}
                        className="min-w-32"
                      >
                        {loading ? (
                          <>
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                            Salvando...
                          </>
                        ) : (
                          <>
                            <Save className="w-4 h-4 mr-2" />
                            {chamadaExiste ? 'Atualizar' : 'Salvar'} Chamada
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="lote">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <SquaresFour className="w-5 h-5" />
                Chamada em Lote
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <Label>Etapa</Label>
                  <Select value={etapaLote.toString()} onValueChange={(v) => setEtapaLote(Number(v))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">1ª Etapa</SelectItem>
                      <SelectItem value="2">2ª Etapa</SelectItem>
                      <SelectItem value="3">3ª Etapa</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Data Início</Label>
                  <Input
                    type="date"
                    value={dataInicioLote}
                    onChange={(e) => setDataInicioLote(e.target.value)}
                  />
                </div>

                <div>
                  <Label>Data Fim</Label>
                  <Input
                    type="date"
                    value={dataFimLote}
                    onChange={(e) => setDataFimLote(e.target.value)}
                  />
                </div>

                <div>
                  <Label>Atividade</Label>
                  <Select value={atividadeLote} onValueChange={setAtividadeLote}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent>
                      {atividades.filter(a => a.etapa === etapaLote).map(atividade => (
                        <SelectItem key={atividade.id} value={atividade.id}>
                          {atividade.nome} - {atividade.turmaNome}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Button onClick={executarChamadaLote} disabled={loading} className="w-full">
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                    Executando...
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4 mr-2" />
                    Executar Chamada em Lote
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="80">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shuffle className="w-5 h-5" />
                Chamada 80% Aleatória
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <Label>Etapa</Label>
                  <Select value={etapa80.toString()} onValueChange={(v) => setEtapa80(Number(v))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">1ª Etapa</SelectItem>
                      <SelectItem value="2">2ª Etapa</SelectItem>
                      <SelectItem value="3">3ª Etapa</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Período</Label>
                  <Select value={periodo80} onValueChange={setPeriodo80}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Manhã">Manhã</SelectItem>
                      <SelectItem value="Tarde">Tarde</SelectItem>
                      <SelectItem value="Noite">Noite</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Turma</Label>
                  <Select value={turma80} onValueChange={setTurma80}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent>
                      {turmasDisponiveis.filter(t => !periodo80 || t.periodo === periodo80).map(turma => (
                        <SelectItem key={turma.id} value={turma.id}>
                          {turma.nome} - {turma.periodo}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Atividade</Label>
                  <Select value={atividade80} onValueChange={setAtividade80}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent>
                      {atividades.filter(a => a.etapa === etapa80 && (!turma80 || a.turmaId === turma80)).map(atividade => (
                        <SelectItem key={atividade.id} value={atividade.id}>
                          {atividade.nome} - {atividade.turmaNome}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Button onClick={executarChamada80Porcento} disabled={loading} className="w-full">
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                    Executando...
                  </>
                ) : (
                  <>
                    <Shuffle className="w-4 h-4 mr-2" />
                    Executar Chamada 80%
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="historico">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="w-5 h-5" />
                Histórico de Chamadas
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <Label>Filtrar por Turma</Label>
                  <Select value={turmaSelected} onValueChange={setTurmaSelected}>
                    <SelectTrigger>
                      <SelectValue placeholder="Todas as turmas" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todas">Todas as turmas</SelectItem>
                      {turmasDisponiveis.map(turma => (
                        <SelectItem key={turma.id} value={turma.id}>
                          {turma.nome} - {turma.periodo}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {chamadaExibicao.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Clock className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>Nenhuma chamada registrada</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {chamadaExibicao.map(chamada => {
                      const atividade = atividades.find(a => a.id === chamada.atividadeId)
                      const turma = turmas.find(t => t.id === chamada.turmaId)
                      const totalPresentes = Object.values(chamada.presencas).filter(Boolean).length
                      const totalAlunos = Object.keys(chamada.presencas).length

                      return (
                        <div key={chamada.id} className="flex items-center justify-between p-4 border rounded-lg">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <h4 className="font-medium">{atividade?.nome || 'Atividade não encontrada'}</h4>
                              <Badge variant="outline">{turma?.nome}</Badge>
                              <Badge variant={chamada.tipo === 'normal' ? 'default' : chamada.tipo === 'lote' ? 'secondary' : 'destructive'}>
                                {chamada.tipo === 'normal' ? 'Normal' : chamada.tipo === 'lote' ? 'Lote' : '80%'}
                              </Badge>
                            </div>
                            <div className="flex items-center gap-4 text-sm text-muted-foreground">
                              <span>Data: {new Date(chamada.data).toLocaleDateString('pt-BR')}</span>
                              <span>Presentes: {totalPresentes}/{totalAlunos}</span>
                              <span>Etapa: {chamada.etapa}</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => deletarChamada(chamada.id)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}