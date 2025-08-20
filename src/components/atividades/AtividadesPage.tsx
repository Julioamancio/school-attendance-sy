import { useState } from 'react'
import { useKV } from '@github/spark/hooks'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { toast } from 'sonner'
import { Plus, Pencil, Trash2, ClipboardText, Copy, CheckSquare, X } from '@phosphor-icons/react'
import { User } from '../../App'

interface AtividadesPageProps {
  user: User
}

interface Atividade {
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

interface Turma {
  id: string
  nome: string
  serie: string
  turno: string
  professor?: string
  ano: number
  cor: string
  totalAlunos: number
}

export function AtividadesPage({ user }: AtividadesPageProps) {
  const [atividades, setAtividades] = useKV<Atividade[]>('atividades', [])
  const [turmas] = useKV<Turma[]>('turmas', [])
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingAtividade, setEditingAtividade] = useState<Atividade | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedTurmaId, setSelectedTurmaId] = useState<string>('')
  const [selectedAtividades, setSelectedAtividades] = useState<string[]>([])
  const [todosSelecionados, setTodosSelecionados] = useState(false)

  const [formData, setFormData] = useState({
    nome: '',
    tipo: 'COMUM' as 'COMUM' | 'PARTICIPACAO',
    turma: '',
    etapa: 1 as 1 | 2 | 3,
    pontos: 10,
    dataInicial: '',
    dataFinal: '',
    diasSemana: [] as string[],
  })

  // Filtrar turmas baseado no papel do usuário
  const turmasDisponiveis = user.role === 'PROFESSOR' 
    ? turmas.filter(t => user.turmasVinculadas?.includes(t.id))
    : turmas

  // Filtrar atividades por turma selecionada
  const atividadesFiltered = atividades
    .filter(atividade => {
      const matchesSearch = atividade.nome.toLowerCase().includes(searchTerm.toLowerCase())
      const matchesTurma = selectedTurmaId === '' || atividade.turma === selectedTurmaId
      const matchesUser = user.role === 'ADM' || (user.turmasVinculadas?.includes(atividade.turma))
      return matchesSearch && matchesTurma && matchesUser
    })

  // Calcular aulas previstas baseado nos dias da semana e período
  const calcularAulasPrevisas = (dataInicial: string, dataFinal: string, diasSemana: string[]) => {
    if (!dataInicial || !dataFinal || diasSemana.length === 0) return 0
    
    const inicio = new Date(dataInicial)
    const fim = new Date(dataFinal)
    let contador = 0
    
    for (let data = new Date(inicio); data <= fim; data.setDate(data.getDate() + 1)) {
      const diaSemana = data.getDay()
      const nomesDias = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']
      if (diasSemana.includes(nomesDias[diaSemana])) {
        contador++
      }
    }
    
    return contador
  }

  const resetForm = () => {
    setFormData({
      nome: '',
      tipo: 'COMUM',
      turma: selectedTurmaId || '',
      etapa: 1,
      pontos: 10,
      dataInicial: '',
      dataFinal: '',
      diasSemana: [],
    })
    setEditingAtividade(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.nome || !formData.turma) {
      toast.error('Preencha todos os campos obrigatórios')
      return
    }

    if (formData.tipo === 'PARTICIPACAO' && (!formData.dataInicial || !formData.dataFinal || formData.diasSemana.length === 0)) {
      toast.error('Para atividades de participação, defina o período e dias da semana')
      return
    }

    try {
      const aulasPrevisas = formData.tipo === 'PARTICIPACAO' 
        ? calcularAulasPrevisas(formData.dataInicial, formData.dataFinal, formData.diasSemana)
        : undefined

      if (editingAtividade) {
        // Editar atividade existente
        setAtividades(current => 
          current.map(atividade => 
            atividade.id === editingAtividade.id 
              ? {
                  ...atividade,
                  nome: formData.nome,
                  tipo: formData.tipo,
                  turma: formData.turma,
                  etapa: formData.etapa,
                  pontos: formData.pontos,
                  dataInicial: formData.dataInicial || undefined,
                  dataFinal: formData.dataFinal || undefined,
                  diasSemana: formData.diasSemana.length > 0 ? formData.diasSemana : undefined,
                  aulasPrevisas
                }
              : atividade
          )
        )
        toast.success('Atividade atualizada com sucesso!')
      } else {
        // Criar nova atividade
        const novaAtividade: Atividade = {
          id: Date.now().toString(),
          nome: formData.nome,
          tipo: formData.tipo,
          turma: formData.turma,
          etapa: formData.etapa,
          pontos: formData.pontos,
          dataInicial: formData.dataInicial || undefined,
          dataFinal: formData.dataFinal || undefined,
          diasSemana: formData.diasSemana.length > 0 ? formData.diasSemana : undefined,
          aulasPrevisas
        }

        setAtividades(current => [...current, novaAtividade])
        toast.success('Atividade criada com sucesso!')
      }

      setIsDialogOpen(false)
      resetForm()
    } catch (error) {
      console.error('Erro ao salvar atividade:', error)
      toast.error('Erro ao salvar atividade')
    }
  }

  const handleEdit = (atividade: Atividade) => {
    setFormData({
      nome: atividade.nome,
      tipo: atividade.tipo,
      turma: atividade.turma,
      etapa: atividade.etapa,
      pontos: atividade.pontos,
      dataInicial: atividade.dataInicial || '',
      dataFinal: atividade.dataFinal || '',
      diasSemana: atividade.diasSemana || [],
    })
    setEditingAtividade(atividade)
    setIsDialogOpen(true)
  }

  const handleDelete = async (id: string) => {
    if (confirm('Tem certeza que deseja excluir esta atividade?')) {
      setAtividades(current => current.filter(a => a.id !== id))
      toast.success('Atividade excluída com sucesso!')
    }
  }

  const handleDuplicate = (atividade: Atividade) => {
    const novaAtividade: Atividade = {
      ...atividade,
      id: Date.now().toString(),
      nome: `${atividade.nome} (Cópia)`
    }
    setAtividades(current => [...current, novaAtividade])
    toast.success('Atividade duplicada com sucesso!')
  }

  const handleSelecionarTodos = () => {
    const novoEstado = !todosSelecionados
    setTodosSelecionados(novoEstado)
    
    if (novoEstado) {
      setSelectedAtividades(atividadesFiltered.map(a => a.id))
    } else {
      setSelectedAtividades([])
    }
  }

  const handleSelecionarAtividade = (atividadeId: string, selected: boolean) => {
    if (selected) {
      setSelectedAtividades(prev => [...prev, atividadeId])
    } else {
      setSelectedAtividades(prev => prev.filter(id => id !== atividadeId))
      setTodosSelecionados(false)
    }
  }

  const handleDeletarSelecionadas = async () => {
    if (selectedAtividades.length === 0) {
      toast.error('Nenhuma atividade selecionada')
      return
    }

    if (confirm(`Tem certeza que deseja excluir ${selectedAtividades.length} atividade(s)?`)) {
      setAtividades(current => current.filter(a => !selectedAtividades.includes(a.id)))
      setSelectedAtividades([])
      setTodosSelecionados(false)
      toast.success(`${selectedAtividades.length} atividade(s) excluída(s) com sucesso!`)
    }
  }

  const turmaInfo = turmas.find(t => t.id === selectedTurmaId)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Atividades</h1>
          <p className="text-muted-foreground">Gerencie as atividades e avaliações das turmas</p>
        </div>
        
        <div className="flex items-center gap-2">
          {selectedAtividades.length > 0 && (
            <Button
              variant="destructive"
              onClick={handleDeletarSelecionadas}
              className="gap-2"
            >
              <Trash2 size={16} />
              Deletar Selecionadas ({selectedAtividades.length})
            </Button>
          )}
          
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={resetForm} className="gap-2">
                <Plus size={16} />
                Nova Atividade
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>
                  {editingAtividade ? 'Editar Atividade' : 'Nova Atividade'}
                </DialogTitle>
              </DialogHeader>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="nome">Nome da Atividade *</Label>
                    <Input
                      id="nome"
                      value={formData.nome}
                      onChange={(e) => setFormData(prev => ({ ...prev, nome: e.target.value }))}
                      placeholder="Ex: Prova de Matemática"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="tipo">Tipo *</Label>
                    <Select 
                      value={formData.tipo} 
                      onValueChange={(value: 'COMUM' | 'PARTICIPACAO') => 
                        setFormData(prev => ({ ...prev, tipo: value }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="COMUM">Atividade Comum</SelectItem>
                        <SelectItem value="PARTICIPACAO">Atividade de Participação</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="turma">Turma *</Label>
                    <Select 
                      value={formData.turma} 
                      onValueChange={(value) => setFormData(prev => ({ ...prev, turma: value }))}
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
                    <Label htmlFor="etapa">Etapa *</Label>
                    <Select 
                      value={formData.etapa.toString()} 
                      onValueChange={(value) => setFormData(prev => ({ ...prev, etapa: Number(value) as 1 | 2 | 3 }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">Etapa 1</SelectItem>
                        <SelectItem value="2">Etapa 2</SelectItem>
                        <SelectItem value="3">Etapa 3</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="pontos">Pontos Totais *</Label>
                    <Input
                      id="pontos"
                      type="number"
                      min="1"
                      max="100"
                      value={formData.pontos}
                      onChange={(e) => setFormData(prev => ({ ...prev, pontos: Number(e.target.value) }))}
                      required
                    />
                  </div>
                </div>

                {formData.tipo === 'PARTICIPACAO' && (
                  <div className="space-y-4 border-t pt-4">
                    <h3 className="text-lg font-medium">Configurações de Participação</h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="dataInicial">Data Inicial *</Label>
                        <Input
                          id="dataInicial"
                          type="date"
                          value={formData.dataInicial}
                          onChange={(e) => setFormData(prev => ({ ...prev, dataInicial: e.target.value }))}
                          required
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="dataFinal">Data Final *</Label>
                        <Input
                          id="dataFinal"
                          type="date"
                          value={formData.dataFinal}
                          onChange={(e) => setFormData(prev => ({ ...prev, dataFinal: e.target.value }))}
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label>Dias da Semana *</Label>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        {['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'].map((dia) => (
                          <div key={dia} className="flex items-center space-x-2">
                            <Checkbox
                              id={dia}
                              checked={formData.diasSemana.includes(dia)}
                              onCheckedChange={(checked) => {
                                if (checked) {
                                  setFormData(prev => ({
                                    ...prev,
                                    diasSemana: [...prev.diasSemana, dia]
                                  }))
                                } else {
                                  setFormData(prev => ({
                                    ...prev,
                                    diasSemana: prev.diasSemana.filter(d => d !== dia)
                                  }))
                                }
                              }}
                            />
                            <Label htmlFor={dia} className="text-sm capitalize">
                              {dia}
                            </Label>
                          </div>
                        ))}
                      </div>
                    </div>

                    {formData.dataInicial && formData.dataFinal && formData.diasSemana.length > 0 && (
                      <div className="bg-muted/50 p-3 rounded-lg">
                        <p className="text-sm text-muted-foreground">
                          <strong>Aulas previstas:</strong> {calcularAulasPrevisas(formData.dataInicial, formData.dataFinal, formData.diasSemana)} aulas
                        </p>
                      </div>
                    )}
                  </div>
                )}

                <div className="flex gap-2 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsDialogOpen(false)}
                  >
                    Cancelar
                  </Button>
                  <Button type="submit">
                    {editingAtividade ? 'Salvar Alterações' : 'Criar Atividade'}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Filtros */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="search">Pesquisar Atividades</Label>
              <Input
                id="search"
                placeholder="Digite o nome da atividade..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="turma-filter">Filtrar por Turma</Label>
              <Select value={selectedTurmaId} onValueChange={setSelectedTurmaId}>
                <SelectTrigger>
                  <SelectValue placeholder="Todas as turmas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Todas as turmas</SelectItem>
                  {turmasDisponiveis.map((turma) => (
                    <SelectItem key={turma.id} value={turma.id}>
                      {turma.nome} - {turma.serie}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {selectedTurmaId && turmaInfo && (
            <div className="mt-4 p-3 bg-muted/50 rounded-lg">
              <p className="text-sm">
                <strong>Turma selecionada:</strong> {turmaInfo.nome} - {turmaInfo.serie} ({turmaInfo.turno}) 
                • <strong>{turmaInfo.totalAlunos}</strong> alunos
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Lista de Atividades */}
      {atividadesFiltered.length > 0 ? (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <ClipboardText className="w-5 h-5" />
                Atividades {selectedTurmaId && turmaInfo && `- ${turmaInfo.nome}`} ({atividadesFiltered.length})
              </CardTitle>
              
              {atividadesFiltered.length > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSelecionarTodos}
                  className="gap-2"
                >
                  {todosSelecionados ? <X size={16} /> : <CheckSquare size={16} />}
                  {todosSelecionados ? 'Desmarcar Todos' : 'Selecionar Todos'}
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {atividadesFiltered.map((atividade) => {
                const turma = turmas.find(t => t.id === atividade.turma)
                const isSelected = selectedAtividades.includes(atividade.id)
                
                return (
                  <div
                    key={atividade.id}
                    className={`flex items-center justify-between p-4 border rounded-lg transition-colors ${
                      isSelected ? 'bg-muted/50 border-primary' : 'hover:bg-muted/25'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={(checked) => 
                          handleSelecionarAtividade(atividade.id, checked as boolean)
                        }
                      />
                      
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-medium">{atividade.nome}</h3>
                          <Badge variant={atividade.tipo === 'PARTICIPACAO' ? 'default' : 'secondary'}>
                            {atividade.tipo === 'PARTICIPACAO' ? 'Participação' : 'Comum'}
                          </Badge>
                          <Badge variant="outline">Etapa {atividade.etapa}</Badge>
                        </div>
                        <div className="text-sm text-muted-foreground space-y-1">
                          <p><strong>Turma:</strong> {turma?.nome || 'Turma não encontrada'}</p>
                          <p><strong>Pontos:</strong> {atividade.pontos}</p>
                          {atividade.tipo === 'PARTICIPACAO' && atividade.aulasPrevisas && (
                            <p><strong>Aulas previstas:</strong> {atividade.aulasPrevisas}</p>
                          )}
                          {atividade.dataInicial && atividade.dataFinal && (
                            <p>
                              <strong>Período:</strong> {new Date(atividade.dataInicial).toLocaleDateString('pt-BR')} até {new Date(atividade.dataFinal).toLocaleDateString('pt-BR')}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDuplicate(atividade)}
                        className="gap-2"
                      >
                        <Copy size={16} />
                        Duplicar
                      </Button>
                      
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(atividade)}
                        className="gap-2"
                      >
                        <Pencil size={16} />
                        Editar
                      </Button>
                      
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDelete(atividade.id)}
                        className="gap-2 text-destructive hover:text-destructive"
                      >
                        <Trash2 size={16} />
                        Deletar
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="text-center py-12">
            <ClipboardText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">
              {selectedTurmaId ? 'Nenhuma atividade encontrada' : 'Selecione uma turma'}
            </h3>
            <p className="text-muted-foreground mb-4">
              {selectedTurmaId 
                ? 'Esta turma não possui atividades cadastradas ou nenhuma corresponde ao filtro aplicado'
                : 'Escolha uma turma para visualizar suas atividades'
              }
            </p>
            <Button onClick={() => { resetForm(); setIsDialogOpen(true); }} className="gap-2">
              <Plus size={16} />
              {selectedTurmaId ? 'Criar Primeira Atividade' : 'Nova Atividade'}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}