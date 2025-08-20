import { useState, useEffect } from 'react'
import { useKV } from '@github/spark/hooks'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { toast } from 'sonner'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { CalendarIcon, Check, X, Users, Clock, BookOpen, Trash2 } from '@phosphor-icons/react'
import type { User } from '@/App'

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

interface ChamadaPageProps {
  user: User
}

export function ChamadaPage({ user }: ChamadaPageProps) {
  const [turmas] = useKV<Turma[]>('turmas', [])
  const [alunos] = useKV<Aluno[]>('alunos', [])
  const [atividades] = useKV<Atividade[]>('atividades', [])
  const [registrosChamada, setRegistrosChamada] = useKV<RegistroChamada[]>('registros_chamada', [])
  
  const [selectedTurma, setSelectedTurma] = useState('')
  const [selectedAtividade, setSelectedAtividade] = useState('')
  const [selectedDate, setSelectedDate] = useState<Date>(new Date())
  const [selectedEtapa, setSelectedEtapa] = useState('')
  const [presencas, setPresencas] = useState<Record<string, boolean>>({})
  const [loading, setLoading] = useState(false)
  
  // Filtros para visualização
  const [viewTurma, setViewTurma] = useState('')
  const [viewEtapa, setViewEtapa] = useState('')
  const [viewData, setViewData] = useState<Date | undefined>(new Date())
  
  // Chamada em lote
  const [showBatchDialog, setShowBatchDialog] = useState(false)
  const [batchStartDate, setBatchStartDate] = useState<Date>(new Date())
  const [batchEndDate, setBatchEndDate] = useState<Date>(new Date())
  const [batchEtapa, setBatchEtapa] = useState('')
  const [batchTurma, setBatchTurma] = useState('')
  const [batchAtividade, setBatchAtividade] = useState('')
  
  // Chamada 80% aleatória
  const [showRandomDialog, setShowRandomDialog] = useState(false)
  const [randomTurma, setRandomTurma] = useState('')
  const [randomEtapa, setRandomEtapa] = useState('')
  const [randomAtividade, setRandomAtividade] = useState('')
  const [randomDate, setRandomDate] = useState<Date>(new Date())

  // Filtrar turmas baseado no papel do usuário
  const turmasDisponiveis = user.role === 'ADM' 
    ? turmas 
    : turmas.filter(t => user.turmasVinculadas?.includes(t.id))

  // Filtrar alunos da turma selecionada
  const alunosDisponiveis = alunos.filter(a => a.turmaId === selectedTurma)

  // Filtrar atividades da turma selecionada
  const atividadesDisponiveis = atividades.filter(a => 
    a.turmaId === selectedTurma && a.etapa === parseInt(selectedEtapa)
  )

  // Verificar se já existe chamada para a data/atividade
  const chamadaExistente = registrosChamada.filter(r => 
    r.atividadeId === selectedAtividade &&
    r.data === format(selectedDate, 'yyyy-MM-dd') &&
    r.turmaId === selectedTurma
  )

  // Registros para visualização
  const registrosParaVisualizacao = registrosChamada.filter(r => {
    if (viewTurma && r.turmaId !== viewTurma) return false
    if (viewEtapa && r.etapa !== parseInt(viewEtapa)) return false
    if (viewData && r.data !== format(viewData, 'yyyy-MM-dd')) return false
    return true
  })

  const handleSelectAll = (presente: boolean) => {
    const newPresencas: Record<string, boolean> = {}
    alunosDisponiveis.forEach(aluno => {
      newPresencas[aluno.id] = presente
    })
    setPresencas(newPresencas)
  }

  const handleSaveChamada = async () => {
    if (!selectedTurma || !selectedAtividade || !selectedEtapa) {
      toast.error('Selecione turma, atividade e etapa')
      return
    }

    if (chamadaExistente.length > 0) {
      toast.error('Já existe chamada para esta atividade na data selecionada')
      return
    }

    setLoading(true)
    try {
      const atividade = atividades.find(a => a.id === selectedAtividade)
      if (!atividade) {
        toast.error('Atividade não encontrada')
        return
      }

      const novosRegistros: RegistroChamada[] = []
      const dataFormatada = format(selectedDate, 'yyyy-MM-dd')

      alunosDisponiveis.forEach(aluno => {
        const presente = presencas[aluno.id] || false
        let pontosGanhos = 0

        if (atividade.tipo === 'participacao' && presente) {
          // Para atividades de participação, calcular pontos baseado na presença
          pontosGanhos = atividade.quantidadeAulas 
            ? atividade.pontosTotais / atividade.quantidadeAulas 
            : atividade.pontosTotais
        }

        novosRegistros.push({
          id: `${aluno.id}-${selectedAtividade}-${dataFormatada}`,
          alunoId: aluno.id,
          atividadeId: selectedAtividade,
          turmaId: selectedTurma,
          data: dataFormatada,
          presente,
          pontosGanhos,
          etapa: parseInt(selectedEtapa)
        })
      })

      await setRegistrosChamada(prev => [...prev, ...novosRegistros])
      
      toast.success(`Chamada salva com sucesso! ${alunosDisponiveis.length} registros criados`)
      
      // Limpar formulário
      setPresencas({})
      setSelectedAtividade('')
      
    } catch (error) {
      console.error('Erro ao salvar chamada:', error)
      toast.error('Erro ao salvar chamada')
    } finally {
      setLoading(false)
    }
  }

  const handleBatchChamada = async () => {
    if (!batchTurma || !batchAtividade || !batchEtapa) {
      toast.error('Preencha todos os campos para chamada em lote')
      return
    }

    setLoading(true)
    try {
      const atividade = atividades.find(a => a.id === batchAtividade)
      if (!atividade) {
        toast.error('Atividade não encontrada')
        return
      }

      const alunosTurma = alunos.filter(a => a.turmaId === batchTurma)
      const novosRegistros: RegistroChamada[] = []
      
      // Gerar datas entre início e fim
      const startDate = new Date(batchStartDate)
      const endDate = new Date(batchEndDate)
      const dates: Date[] = []
      
      for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
        dates.push(new Date(d))
      }

      dates.forEach(date => {
        const dataFormatada = format(date, 'yyyy-MM-dd')
        
        alunosTurma.forEach(aluno => {
          // Todos presentes na chamada em lote
          let pontosGanhos = 0
          if (atividade.tipo === 'participacao') {
            pontosGanhos = atividade.quantidadeAulas 
              ? atividade.pontosTotais / atividade.quantidadeAulas 
              : atividade.pontosTotais
          }

          novosRegistros.push({
            id: `${aluno.id}-${batchAtividade}-${dataFormatada}`,
            alunoId: aluno.id,
            atividadeId: batchAtividade,
            turmaId: batchTurma,
            data: dataFormatada,
            presente: true,
            pontosGanhos,
            etapa: parseInt(batchEtapa)
          })
        })
      })

      await setRegistrosChamada(prev => [...prev, ...novosRegistros])
      
      toast.success(`Chamada em lote executada! ${novosRegistros.length} registros criados`)
      setShowBatchDialog(false)
      
    } catch (error) {
      console.error('Erro na chamada em lote:', error)
      toast.error('Erro ao executar chamada em lote')
    } finally {
      setLoading(false)
    }
  }

  const handleRandomChamada = async () => {
    if (!randomTurma || !randomAtividade || !randomEtapa) {
      toast.error('Preencha todos os campos para chamada aleatória')
      return
    }

    setLoading(true)
    try {
      const atividade = atividades.find(a => a.id === randomAtividade)
      if (!atividade) {
        toast.error('Atividade não encontrada')
        return
      }

      const alunosTurma = alunos.filter(a => a.turmaId === randomTurma)
      const novosRegistros: RegistroChamada[] = []
      const dataFormatada = format(randomDate, 'yyyy-MM-dd')
      
      // 80% dos alunos presentes aleatoriamente
      const quantidadePresentes = Math.floor(alunosTurma.length * 0.8)
      const alunosEmbaralhados = [...alunosTurma].sort(() => Math.random() - 0.5)
      
      alunosTurma.forEach((aluno, index) => {
        const presente = index < quantidadePresentes
        let pontosGanhos = 0

        if (atividade.tipo === 'participacao' && presente) {
          pontosGanhos = atividade.quantidadeAulas 
            ? atividade.pontosTotais / atividade.quantidadeAulas 
            : atividade.pontosTotais
        }

        novosRegistros.push({
          id: `${aluno.id}-${randomAtividade}-${dataFormatada}`,
          alunoId: aluno.id,
          atividadeId: randomAtividade,
          turmaId: randomTurma,
          data: dataFormatada,
          presente,
          pontosGanhos,
          etapa: parseInt(randomEtapa)
        })
      })

      await setRegistrosChamada(prev => [...prev, ...novosRegistros])
      
      toast.success(`Chamada 80% executada! ${quantidadePresentes} de ${alunosTurma.length} alunos presentes`)
      setShowRandomDialog(false)
      
    } catch (error) {
      console.error('Erro na chamada aleatória:', error)
      toast.error('Erro ao executar chamada aleatória')
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteChamada = async (registroId: string) => {
    try {
      await setRegistrosChamada(prev => prev.filter(r => r.id !== registroId))
      toast.success('Registro de chamada excluído')
    } catch (error) {
      toast.error('Erro ao excluir registro')
    }
  }

  const handleDeleteAllChamadas = async () => {
    if (!viewTurma) {
      toast.error('Selecione uma turma para excluir todas as chamadas')
      return
    }

    try {
      await setRegistrosChamada(prev => prev.filter(r => r.turmaId !== viewTurma))
      toast.success('Todas as chamadas da turma foram excluídas')
    } catch (error) {
      toast.error('Erro ao excluir chamadas')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Chamada</h1>
        <div className="flex gap-2">
          <Dialog open={showBatchDialog} onOpenChange={setShowBatchDialog}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Clock className="w-4 h-4 mr-2" />
                Lote
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Chamada em Lote</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Turma</Label>
                  <Select value={batchTurma} onValueChange={setBatchTurma}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione a turma" />
                    </SelectTrigger>
                    <SelectContent>
                      {turmasDisponiveis.map(turma => (
                        <SelectItem key={turma.id} value={turma.id}>
                          {turma.nome} - {turma.etapa}ª Etapa
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label>Etapa</Label>
                  <Select value={batchEtapa} onValueChange={setBatchEtapa}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione a etapa" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">1ª Etapa</SelectItem>
                      <SelectItem value="2">2ª Etapa</SelectItem>
                      <SelectItem value="3">3ª Etapa</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Atividade</Label>
                  <Select value={batchAtividade} onValueChange={setBatchAtividade}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione a atividade" />
                    </SelectTrigger>
                    <SelectContent>
                      {atividades
                        .filter(a => a.turmaId === batchTurma && a.etapa === parseInt(batchEtapa))
                        .map(atividade => (
                          <SelectItem key={atividade.id} value={atividade.id}>
                            {atividade.nome} ({atividade.tipo}) - {atividade.etapa}ª Etapa
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Data Início</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className="w-full justify-start">
                          <CalendarIcon className="w-4 h-4 mr-2" />
                          {format(batchStartDate, "dd/MM/yyyy", { locale: ptBR })}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent>
                        <Calendar
                          mode="single"
                          selected={batchStartDate}
                          onSelect={(date) => date && setBatchStartDate(date)}
                          locale={ptBR}
                        />
                      </PopoverContent>
                    </Popover>
                  </div>

                  <div>
                    <Label>Data Fim</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className="w-full justify-start">
                          <CalendarIcon className="w-4 h-4 mr-2" />
                          {format(batchEndDate, "dd/MM/yyyy", { locale: ptBR })}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent>
                        <Calendar
                          mode="single"
                          selected={batchEndDate}
                          onSelect={(date) => date && setBatchEndDate(date)}
                          locale={ptBR}
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>

                <Button 
                  onClick={handleBatchChamada} 
                  disabled={loading}
                  className="w-full"
                >
                  {loading ? 'Executando...' : 'Executar Chamada em Lote'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={showRandomDialog} onOpenChange={setShowRandomDialog}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Users className="w-4 h-4 mr-2" />
                80% Aleatória
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Chamada 80% Aleatória</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Turma</Label>
                  <Select value={randomTurma} onValueChange={setRandomTurma}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione a turma" />
                    </SelectTrigger>
                    <SelectContent>
                      {turmasDisponiveis.map(turma => (
                        <SelectItem key={turma.id} value={turma.id}>
                          {turma.nome} - {turma.etapa}ª Etapa
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Etapa</Label>
                  <Select value={randomEtapa} onValueChange={setRandomEtapa}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione a etapa" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">1ª Etapa</SelectItem>
                      <SelectItem value="2">2ª Etapa</SelectItem>
                      <SelectItem value="3">3ª Etapa</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Atividade</Label>
                  <Select value={randomAtividade} onValueChange={setRandomAtividade}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione a atividade" />
                    </SelectTrigger>
                    <SelectContent>
                      {atividades
                        .filter(a => a.turmaId === randomTurma && a.etapa === parseInt(randomEtapa))
                        .map(atividade => (
                          <SelectItem key={atividade.id} value={atividade.id}>
                            {atividade.nome} ({atividade.tipo}) - {atividade.etapa}ª Etapa
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Data</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="w-full justify-start">
                        <CalendarIcon className="w-4 h-4 mr-2" />
                        {format(randomDate, "dd/MM/yyyy", { locale: ptBR })}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent>
                      <Calendar
                        mode="single"
                        selected={randomDate}
                        onSelect={(date) => date && setRandomDate(date)}
                        locale={ptBR}
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                <Button 
                  onClick={handleRandomChamada} 
                  disabled={loading}
                  className="w-full"
                >
                  {loading ? 'Executando...' : 'Executar Chamada 80%'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Tabs defaultValue="nova" className="space-y-6">
        <TabsList>
          <TabsTrigger value="nova">Nova Chamada</TabsTrigger>
          <TabsTrigger value="visualizar">Visualizar Chamadas</TabsTrigger>
        </TabsList>

        <TabsContent value="nova" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="w-5 h-5" />
                Lançar Chamada
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <Label>Turma</Label>
                  <Select value={selectedTurma} onValueChange={setSelectedTurma}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione a turma" />
                    </SelectTrigger>
                    <SelectContent>
                      {turmasDisponiveis.map(turma => (
                        <SelectItem key={turma.id} value={turma.id}>
                          {turma.nome} - {turma.etapa}ª Etapa
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Etapa</Label>
                  <Select value={selectedEtapa} onValueChange={setSelectedEtapa}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione a etapa" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">1ª Etapa</SelectItem>
                      <SelectItem value="2">2ª Etapa</SelectItem>
                      <SelectItem value="3">3ª Etapa</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Atividade</Label>
                  <Select value={selectedAtividade} onValueChange={setSelectedAtividade}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione a atividade" />
                    </SelectTrigger>
                    <SelectContent>
                      {atividadesDisponiveis.map(atividade => (
                        <SelectItem key={atividade.id} value={atividade.id}>
                          {atividade.nome} ({atividade.tipo}) - {atividade.etapa}ª Etapa
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Data</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="w-full justify-start">
                        <CalendarIcon className="w-4 h-4 mr-2" />
                        {format(selectedDate, "dd/MM/yyyy", { locale: ptBR })}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent>
                      <Calendar
                        mode="single"
                        selected={selectedDate}
                        onSelect={(date) => date && setSelectedDate(date)}
                        locale={ptBR}
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              </div>

              {selectedTurma && selectedEtapa && (
                <>
                  <div className="flex gap-2 pt-4 border-t">
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => handleSelectAll(true)}
                    >
                      Selecionar Todos
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => handleSelectAll(false)}
                    >
                      Desselecionar Todos
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {alunosDisponiveis.map(aluno => (
                      <div 
                        key={aluno.id} 
                        className="flex items-center justify-between p-4 border rounded-lg"
                      >
                        <span className="font-medium">{aluno.nome}</span>
                        <div className="flex items-center gap-2">
                          <Checkbox
                            checked={presencas[aluno.id] || false}
                            onCheckedChange={(checked) => 
                              setPresencas(prev => ({ ...prev, [aluno.id]: !!checked }))
                            }
                          />
                          <Badge variant={presencas[aluno.id] ? "default" : "secondary"}>
                            {presencas[aluno.id] ? "Presente" : "Ausente"}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-end pt-4 border-t">
                    <Button 
                      onClick={handleSaveChamada} 
                      disabled={loading || chamadaExistente.length > 0}
                      className="min-w-[150px]"
                    >
                      {loading ? 'Salvando...' : 'Salvar Chamada'}
                    </Button>
                  </div>

                  {chamadaExistente.length > 0 && (
                    <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                      <p className="text-yellow-800">
                        Já existe chamada para esta atividade na data selecionada.
                      </p>
                    </div>
                  )}
                </>
              )}

              {selectedTurma && alunosDisponiveis.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  <Users className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>Nenhum aluno encontrado nesta turma</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="visualizar" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Filtros de Visualização</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label>Turma</Label>
                  <Select value={viewTurma} onValueChange={setViewTurma}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione a turma" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">Todas as turmas</SelectItem>
                      {turmasDisponiveis.map(turma => (
                        <SelectItem key={turma.id} value={turma.id}>
                          {turma.nome} - {turma.etapa}ª Etapa
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Etapa</Label>
                  <Select value={viewEtapa} onValueChange={setViewEtapa}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione a etapa" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">Todas as etapas</SelectItem>
                      <SelectItem value="1">1ª Etapa</SelectItem>
                      <SelectItem value="2">2ª Etapa</SelectItem>
                      <SelectItem value="3">3ª Etapa</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Data</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="w-full justify-start">
                        <CalendarIcon className="w-4 h-4 mr-2" />
                        {viewData ? format(viewData, "dd/MM/yyyy", { locale: ptBR }) : "Todas as datas"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent>
                      <Calendar
                        mode="single"
                        selected={viewData}
                        onSelect={setViewData}
                        locale={ptBR}
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              </div>

              {viewTurma && (
                <div className="pt-4 border-t mt-4">
                  <Button 
                    variant="destructive" 
                    size="sm"
                    onClick={handleDeleteAllChamadas}
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Excluir Todas as Chamadas desta Turma
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Registros de Chamada</CardTitle>
            </CardHeader>
            <CardContent>
              {registrosParaVisualizacao.length > 0 ? (
                <div className="space-y-4">
                  {registrosParaVisualizacao.map(registro => {
                    const aluno = alunos.find(a => a.id === registro.alunoId)
                    const atividade = atividades.find(a => a.id === registro.atividadeId)
                    const turma = turmas.find(t => t.id === registro.turmaId)

                    return (
                      <div 
                        key={registro.id} 
                        className="flex items-center justify-between p-4 border rounded-lg"
                      >
                        <div className="space-y-1">
                          <div className="font-medium">{aluno?.nome}</div>
                          <div className="text-sm text-muted-foreground">
                            {turma?.nome} - {atividade?.nome} ({atividade?.etapa}ª Etapa)
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {format(new Date(registro.data), "dd/MM/yyyy", { locale: ptBR })}
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <Badge variant={registro.presente ? "default" : "secondary"}>
                            {registro.presente ? "Presente" : "Ausente"}
                          </Badge>
                          <span className="text-sm font-medium">
                            {registro.pontosGanhos} pts
                          </span>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteChamada(registro.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <BookOpen className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>Nenhum registro de chamada encontrado</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}