import { useState } from 'react'
import { useKV } from '@github/spark/hooks'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { toast } from 'sonner'
import { Plus, Pencil, Trash2, ClipboardText, Calendar, Clock, Copy, TrashSimple } from '@phosphor-icons/react'
import { User } from '../../App'

interface AtividadesPageProps {
  user: User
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

export function AtividadesPage({ user }: AtividadesPageProps) {
  const [atividades, setAtividades] = useKV<Atividade[]>('atividades', [])
  const [turmas] = useKV('turmas', [])
  const [professores] = useKV('professores', [])
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingAtividade, setEditingAtividade] = useState<Atividade | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedAtividades, setSelectedAtividades] = useState<string[]>([])
  const [selectedTurmaId, setSelectedTurmaId] = useState<string>('')

  const [formData, setFormData] = useState({
    nome: '',
    descricao: '',
    turmaId: '',
    tipo: 'Comum' as const,
    etapa: '1' as const,
    diaSemana: 'Segunda' as const,
    dataInicio: '',
    dataFim: '',
    pontosMaximos: 10
  })

  // Função para calcular a quantidade de aulas entre duas datas em um dia da semana específico
  const calcularQuantidadeAulas = (dataInicio: string, dataFim: string, diaSemana: string) => {
    if (!dataInicio || !dataFim) return 0

    const inicio = new Date(dataInicio)
    const fim = new Date(dataFim)
    const diasSemana = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']
    const diaIndex = diasSemana.indexOf(diaSemana)

    let count = 0
    const current = new Date(inicio)

    while (current <= fim) {
      if (current.getDay() === diaIndex) {
        count++
      }
      current.setDate(current.getDate() + 1)
    }

    return count
  }

  const resetForm = () => {
    setFormData({
      nome: '',
      descricao: '',
      turmaId: selectedTurmaId || '', // Pré-seleciona a turma se já tiver uma selecionada
      tipo: 'Comum',
      etapa: '1',
      diaSemana: 'Segunda',
      dataInicio: '',
      dataFim: '',
      pontosMaximos: 10
    })
    setEditingAtividade(null)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.turmaId) {
      toast.error('Por favor, selecione uma turma')
      return
    }

    if (!formData.dataInicio || !formData.dataFim) {
      toast.error('Por favor, informe as datas de início e fim')
      return
    }

    if (new Date(formData.dataInicio) > new Date(formData.dataFim)) {
      toast.error('A data de início deve ser anterior à data de fim')
      return
    }
    
    const turmaSelecionada = turmas.find((t: any) => t.id === formData.turmaId)
    const professor = user.role === 'ADM' 
      ? professores.find((p: any) => p.id === turmaSelecionada?.professorId)
      : { id: user.id, nome: user.name }

    const quantidadeAulas = calcularQuantidadeAulas(formData.dataInicio, formData.dataFim, formData.diaSemana)
    
    if (editingAtividade) {
      setAtividades((currentAtividades) =>
        currentAtividades.map((atividade) =>
          atividade.id === editingAtividade.id
            ? {
                ...atividade,
                ...formData,
                turmaNome: turmaSelecionada?.nome || '',
                professorId: professor?.id || user.id,
                professorNome: professor?.nome || user.name,
                quantidadeAulas
              }
            : atividade
        )
      )
      toast.success('Atividade atualizada com sucesso!')
    } else {
      const novaAtividade: Atividade = {
        id: Date.now().toString(),
        ...formData,
        turmaNome: turmaSelecionada?.nome || '',
        professorId: professor?.id || user.id,
        professorNome: professor?.nome || user.name,
        quantidadeAulas
      }
      
      setAtividades((currentAtividades) => [...currentAtividades, novaAtividade])
      toast.success('Atividade criada com sucesso!')
    }
    
    setIsDialogOpen(false)
    resetForm()
  }

  const handleEdit = (atividade: Atividade) => {
    setEditingAtividade(atividade)
    setFormData({
      nome: atividade.nome,
      descricao: atividade.descricao,
      turmaId: atividade.turmaId,
      tipo: atividade.tipo,
      etapa: atividade.etapa,
      diaSemana: atividade.diaSemana,
      dataInicio: atividade.dataInicio,
      dataFim: atividade.dataFim,
      pontosMaximos: atividade.pontosMaximos
    })
    setIsDialogOpen(true)
  }

  const handleDelete = (id: string) => {
    if (confirm('Tem certeza que deseja excluir esta atividade?')) {
      setAtividades((currentAtividades) => currentAtividades.filter((atividade) => atividade.id !== id))
      toast.success('Atividade excluída com sucesso!')
    }
  }

  const handleDuplicate = (atividade: Atividade) => {
    const novaAtividade: Atividade = {
      ...atividade,
      id: Date.now().toString(),
      nome: `${atividade.nome} (Cópia)`
    }
    
    setAtividades((currentAtividades) => [...currentAtividades, novaAtividade])
    toast.success('Atividade duplicada com sucesso!')
  }

  const handleSelectAll = () => {
    const currentFiltered = getFilteredAtividades()
    if (selectedAtividades.length === currentFiltered.length) {
      setSelectedAtividades([])
    } else {
      setSelectedAtividades(currentFiltered.map(a => a.id))
    }
  }

  const handleSelectAtividade = (id: string) => {
    setSelectedAtividades((current) => 
      current.includes(id) 
        ? current.filter(atividadeId => atividadeId !== id)
        : [...current, id]
    )
  }

  const handleDeleteSelected = () => {
    if (selectedAtividades.length === 0) {
      toast.error('Selecione pelo menos uma atividade para excluir')
      return
    }

    if (confirm(`Tem certeza que deseja excluir ${selectedAtividades.length} atividade(s) selecionada(s)?`)) {
      setAtividades((currentAtividades) => 
        currentAtividades.filter((atividade) => !selectedAtividades.includes(atividade.id))
      )
      setSelectedAtividades([])
      toast.success(`${selectedAtividades.length} atividade(s) excluída(s) com sucesso!`)
    }
  }

  const getFilteredTurmas = () => {
    if (user.role === 'ADM') {
      return turmas
    }
    return turmas.filter((turma: any) => 
      user.turmasVinculadas?.includes(turma.id)
    )
  }

  const getFilteredAtividades = () => {
    let filtered = atividades

    // Filtrar apenas atividades da turma selecionada
    if (selectedTurmaId) {
      filtered = filtered.filter(atividade => atividade.turmaId === selectedTurmaId)
    } else {
      // Se nenhuma turma for selecionada, não mostrar nenhuma atividade
      return []
    }

    if (user.role === 'PROFESSOR') {
      filtered = filtered.filter(atividade => atividade.professorId === user.id)
    }

    return filtered.filter((atividade) =>
      atividade.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
      atividade.turmaNome.toLowerCase().includes(searchTerm.toLowerCase()) ||
      atividade.tipo.toLowerCase().includes(searchTerm.toLowerCase())
    )
  }

  const filteredAtividades = getFilteredAtividades()
  const turmasDisponiveis = getFilteredTurmas()
  const selectedTurma = turmas.find((t: any) => t.id === selectedTurmaId)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Atividades</h1>
          <p className="text-muted-foreground">
            {user.role === 'ADM' ? 'Gerencie todas as atividades da escola' : 'Gerencie suas atividades'}
          </p>
        </div>
        
        {selectedTurmaId && (
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={resetForm}>
                <Plus className="mr-2 h-4 w-4" />
                Nova Atividade
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>
                  {editingAtividade ? 'Editar Atividade' : 'Nova Atividade'}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="nome">Nome da Atividade</Label>
                  <Input
                    id="nome"
                    value={formData.nome}
                    onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                    placeholder="Ex: Prova de Matemática"
                    required
                  />
                </div>
                
                <div>
                  <Label htmlFor="descricao">Descrição</Label>
                  <Textarea
                    id="descricao"
                    value={formData.descricao}
                    onChange={(e) => setFormData({ ...formData, descricao: e.target.value })}
                    placeholder="Descrição da atividade..."
                    rows={3}
                  />
                </div>
                
                <div>
                  <Label htmlFor="turma">Turma</Label>
                  <Select value={formData.turmaId} onValueChange={(value) => setFormData({ ...formData, turmaId: value })}>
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
                </div>
                
                <div>
                  <Label htmlFor="tipo">Tipo de Atividade</Label>
                  <Select value={formData.tipo} onValueChange={(value: any) => setFormData({ ...formData, tipo: value })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o tipo" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Comum">Atividade Comum</SelectItem>
                      <SelectItem value="Participação">Atividade de Participação</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground mt-1">
                    {formData.tipo === 'Comum' 
                      ? 'Pontuação dada manualmente pelo professor' 
                      : 'Pontuação baseada na presença em aula'
                    }
                  </p>
                </div>
                
                <div>
                  <Label htmlFor="etapa">Etapa</Label>
                  <Select value={formData.etapa} onValueChange={(value: any) => setFormData({ ...formData, etapa: value })}>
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
                  <Label htmlFor="diaSemana">Dia da Semana</Label>
                  <Select value={formData.diaSemana} onValueChange={(value: any) => setFormData({ ...formData, diaSemana: value })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o dia" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Segunda">Segunda-feira</SelectItem>
                      <SelectItem value="Terça">Terça-feira</SelectItem>
                      <SelectItem value="Quarta">Quarta-feira</SelectItem>
                      <SelectItem value="Quinta">Quinta-feira</SelectItem>
                      <SelectItem value="Sexta">Sexta-feira</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="dataInicio">Data de Início</Label>
                    <Input
                      id="dataInicio"
                      type="date"
                      value={formData.dataInicio}
                      onChange={(e) => setFormData({ ...formData, dataInicio: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="dataFim">Data de Fim</Label>
                    <Input
                      id="dataFim"
                      type="date"
                      value={formData.dataFim}
                      onChange={(e) => setFormData({ ...formData, dataFim: e.target.value })}
                      required
                    />
                  </div>
                </div>

                {formData.dataInicio && formData.dataFim && formData.diaSemana && (
                  <div className="p-3 bg-muted rounded-lg">
                    <p className="text-sm font-medium">
                      Quantidade de aulas calculada: {calcularQuantidadeAulas(formData.dataInicio, formData.dataFim, formData.diaSemana)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Baseado no período de {new Date(formData.dataInicio).toLocaleDateString()} até {new Date(formData.dataFim).toLocaleDateString()} nas {formData.diaSemana}s
                    </p>
                  </div>
                )}
                
                <div>
                  <Label htmlFor="pontosMaximos">Pontos Máximos</Label>
                  <Input
                    id="pontosMaximos"
                    type="number"
                    min={1}
                    step="0.1"
                    value={formData.pontosMaximos}
                    onChange={(e) => setFormData({ ...formData, pontosMaximos: parseFloat(e.target.value) })}
                    required
                  />
                </div>
                
                <div className="flex justify-end gap-2 pt-4">
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Cancelar
                  </Button>
                  <Button type="submit">
                    {editingAtividade ? 'Atualizar' : 'Criar'} Atividade
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Seleção de Turma */}
      <Card>
        <CardHeader>
          <CardTitle>Selecionar Turma</CardTitle>
          <p className="text-sm text-muted-foreground">
            Escolha uma turma para visualizar suas atividades
          </p>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {turmasDisponiveis.map((turma: any) => (
              <Card 
                key={turma.id} 
                className={`cursor-pointer transition-colors hover:bg-muted/50 ${
                  selectedTurmaId === turma.id ? 'ring-2 ring-primary bg-primary/5' : ''
                }`}
                onClick={() => {
                  setSelectedTurmaId(turma.id)
                  setSelectedAtividades([])
                  setSearchTerm('')
                }}
              >
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold">{turma.nome}</h3>
                      <p className="text-sm text-muted-foreground">
                        {turma.serie} - {turma.ano}
                      </p>
                    </div>
                    <Badge variant="secondary">
                      {atividades.filter(a => a.turmaId === turma.id).length} atividades
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>

      {selectedTurmaId && selectedTurma && (
        <>
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold">
                Atividades da Turma: {selectedTurma.nome}
              </h2>
              <p className="text-sm text-muted-foreground">
                {filteredAtividades.length} atividade(s) encontrada(s)
              </p>
            </div>
            <Button
              variant="outline"
              onClick={() => setSelectedTurmaId('')}
              size="sm"
            >
              Voltar às Turmas
            </Button>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex-1">
              <Input
                placeholder="Buscar atividades..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            
            {filteredAtividades.length > 0 && (
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  onClick={handleSelectAll}
                  size="sm"
                >
                  {selectedAtividades.length === filteredAtividades.length ? 'Desmarcar Todas' : 'Selecionar Todas'}
                </Button>
                
                {selectedAtividades.length > 0 && (
                  <Button
                    variant="destructive"
                    onClick={handleDeleteSelected}
                    size="sm"
                  >
                    <TrashSimple className="mr-2 h-4 w-4" />
                    Excluir Selecionadas ({selectedAtividades.length})
                  </Button>
                )}
              </div>
            )}
          </div>
        </>
      )}

      {!selectedTurmaId && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-8">
            <ClipboardText className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground text-center">
              Selecione uma turma para visualizar suas atividades
            </p>
          </CardContent>
        </Card>
      )}

      {selectedTurmaId && (
        <div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredAtividades.map((atividade) => {
              return (
                <Card key={atividade.id} className={selectedAtividades.includes(atividade.id) ? 'ring-2 ring-primary' : ''}>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Checkbox
                          checked={selectedAtividades.includes(atividade.id)}
                          onCheckedChange={() => handleSelectAtividade(atividade.id)}
                        />
                        <CardTitle className="text-lg">{atividade.nome}</CardTitle>
                      </div>
                      <Badge variant={
                        atividade.tipo === 'Comum' ? 'default' :
                        atividade.tipo === 'Participação' ? 'secondary' :
                        'outline'
                      }>
                        {atividade.tipo}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3 mb-4">
                      <div className="flex items-center gap-2">
                        <ClipboardText className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">{atividade.turmaNome}</span>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">
                          {new Date(atividade.dataInicio).toLocaleDateString('pt-BR')} - {new Date(atividade.dataFim).toLocaleDateString('pt-BR')}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-xs bg-muted px-2 py-1 rounded">
                          {atividade.etapa}ª Etapa
                        </span>
                        <span className="text-xs bg-muted px-2 py-1 rounded">
                          {atividade.diaSemana}s
                        </span>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">
                          {atividade.quantidadeAulas} aulas
                        </span>
                      </div>
                      
                      {atividade.descricao && (
                        <p className="text-sm text-muted-foreground">
                          {atividade.descricao}
                        </p>
                      )}
                      
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Pontos máximos:</span>
                        <Badge variant="outline">{atividade.pontosMaximos}</Badge>
                      </div>

                      {atividade.tipo === 'Participação' && (
                        <div className="p-2 bg-blue-50 border border-blue-200 rounded text-xs text-blue-700">
                          <strong>Atividade de Participação:</strong> Pontos calculados automaticamente baseados na presença
                        </div>
                      )}
                    </div>
                    
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(atividade)}
                        className="flex-1"
                      >
                        <Pencil className="h-4 w-4 mr-1" />
                        Editar
                      </Button>
                      
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDuplicate(atividade)}
                        className="text-blue-600 hover:bg-blue-50"
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                      
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDelete(atividade.id)}
                        className="text-destructive hover:bg-destructive hover:text-destructive-foreground"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>

          {filteredAtividades.length === 0 && selectedTurmaId && (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-8">
                <ClipboardText className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground text-center">
                  {searchTerm ? 'Nenhuma atividade encontrada' : 'Nenhuma atividade cadastrada para esta turma'}
                </p>
                {!searchTerm && (
                  <p className="text-sm text-muted-foreground mt-2">
                    Clique em "Nova Atividade" para começar
                  </p>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  )
}