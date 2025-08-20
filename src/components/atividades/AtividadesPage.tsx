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
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { toast } from 'sonner'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Plus, Pencil, Trash2, ClipboardText, Copy, CheckSquare, CalendarIcon, Users } from '@phosphor-icons/react'
import { User } from '../../App'

interface AtividadesPageProps {
  user: User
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

interface Turma {
  id: string
  nome: string
  etapa: number
  turno: 'matutino' | 'vespertino' | 'noturno'
  totalAlunos: number
}

const diasSemana = [
  { value: 'segunda', label: 'Segunda-feira' },
  { value: 'terca', label: 'Terça-feira' },
  { value: 'quarta', label: 'Quarta-feira' },
  { value: 'quinta', label: 'Quinta-feira' },
  { value: 'sexta', label: 'Sexta-feira' },
  { value: 'sabado', label: 'Sábado' },
  { value: 'domingo', label: 'Domingo' }
]

export function AtividadesPage({ user }: AtividadesPageProps) {
  const [atividades, setAtividades] = useKV<Atividade[]>('atividades', [])
  const [turmas] = useKV<Turma[]>('turmas', [])
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingAtividade, setEditingAtividade] = useState<Atividade | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedTurmaId, setSelectedTurmaId] = useState<string>('')
  const [selectedAtividades, setSelectedAtividades] = useState<string[]>([])

  const [formData, setFormData] = useState({
    nome: '',
    tipo: 'comum' as 'comum' | 'participacao',
    pontosTotais: 0,
    etapa: 1,
    turmaId: '',
    quantidadeAulas: 0,
    diaSemana: '',
    dataInicio: null as Date | null,
    dataFim: null as Date | null
  })

  // Filtrar turmas baseado no papel do usuário
  const turmasDisponiveis = user.role === 'ADM' 
    ? turmas 
    : turmas.filter(t => user.turmasVinculadas?.includes(t.id))

  // Filtrar atividades baseado na turma selecionada e busca
  const atividadesExibidas = atividades.filter(atividade => {
    const matchesTurma = !selectedTurmaId || atividade.turmaId === selectedTurmaId
    const matchesSearch = !searchTerm || atividade.nome.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesUserRole = user.role === 'ADM' || user.turmasVinculadas?.includes(atividade.turmaId)
    return matchesTurma && matchesSearch && matchesUserRole
  })

  const resetForm = () => {
    setFormData({
      nome: '',
      tipo: 'comum',
      pontosTotais: 0,
      etapa: 1,
      turmaId: '',
      quantidadeAulas: 0,
      diaSemana: '',
      dataInicio: null,
      dataFim: null
    })
    setEditingAtividade(null)
  }

  const calcularQuantidadeAulas = (dataInicio: Date, dataFim: Date, diaSemana: string) => {
    if (!dataInicio || !dataFim || !diaSemana) return 0

    const diasMap: Record<string, number> = {
      'domingo': 0, 'segunda': 1, 'terca': 2, 'quarta': 3,
      'quinta': 4, 'sexta': 5, 'sabado': 6
    }

    const diaNumero = diasMap[diaSemana]
    let contador = 0
    const dataAtual = new Date(dataInicio)

    while (dataAtual <= dataFim) {
      if (dataAtual.getDay() === diaNumero) {
        contador++
      }
      dataAtual.setDate(dataAtual.getDate() + 1)
    }

    return contador
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.nome.trim() || !formData.turmaId || formData.pontosTotais <= 0) {
      toast.error('Nome, turma e pontos são obrigatórios')
      return
    }

    // Validações para atividade de participação
    if (formData.tipo === 'participacao') {
      if (!formData.dataInicio || !formData.dataFim || !formData.diaSemana) {
        toast.error('Para atividades de participação, data inicial, final e dia da semana são obrigatórios')
        return
      }

      const aulas = calcularQuantidadeAulas(formData.dataInicio, formData.dataFim, formData.diaSemana)
      formData.quantidadeAulas = aulas
    }

    try {
      const atividadeData = {
        ...formData,
        dataInicio: formData.dataInicio ? format(formData.dataInicio, 'yyyy-MM-dd') : undefined,
        dataFim: formData.dataFim ? format(formData.dataFim, 'yyyy-MM-dd') : undefined
      }

      if (editingAtividade) {
        // Atualizar atividade existente
        await setAtividades(prev => prev.map(atividade => 
          atividade.id === editingAtividade.id 
            ? { ...atividade, ...atividadeData }
            : atividade
        ))
        toast.success('Atividade atualizada com sucesso!')
      } else {
        // Criar nova atividade
        const novaAtividade: Atividade = {
          id: Date.now().toString(),
          ...atividadeData
        }
        
        await setAtividades(prev => [...prev, novaAtividade])
        toast.success('Atividade criada com sucesso!')
      }
      
      setIsDialogOpen(false)
      resetForm()
    } catch (error) {
      toast.error('Erro ao salvar atividade')
    }
  }

  const handleEdit = (atividade: Atividade) => {
    setEditingAtividade(atividade)
    setFormData({
      nome: atividade.nome,
      tipo: atividade.tipo,
      pontosTotais: atividade.pontosTotais,
      etapa: atividade.etapa,
      turmaId: atividade.turmaId,
      quantidadeAulas: atividade.quantidadeAulas || 0,
      diaSemana: atividade.diaSemana || '',
      dataInicio: atividade.dataInicio ? new Date(atividade.dataInicio) : null,
      dataFim: atividade.dataFim ? new Date(atividade.dataFim) : null
    })
    setIsDialogOpen(true)
  }

  const handleDelete = async (atividadeId: string) => {
    try {
      await setAtividades(prev => prev.filter(atividade => atividade.id !== atividadeId))
      toast.success('Atividade excluída com sucesso!')
      setSelectedAtividades(prev => prev.filter(id => id !== atividadeId))
    } catch (error) {
      toast.error('Erro ao excluir atividade')
    }
  }

  const handleDuplicate = async (atividade: Atividade) => {
    try {
      const novaAtividade: Atividade = {
        ...atividade,
        id: Date.now().toString(),
        nome: `${atividade.nome} (Cópia)`
      }
      
      await setAtividades(prev => [...prev, novaAtividade])
      toast.success('Atividade duplicada com sucesso!')
    } catch (error) {
      toast.error('Erro ao duplicar atividade')
    }
  }

  const handleSelectAtividade = (atividadeId: string) => {
    setSelectedAtividades(prev => 
      prev.includes(atividadeId)
        ? prev.filter(id => id !== atividadeId)
        : [...prev, atividadeId]
    )
  }

  const handleSelectAll = () => {
    if (selectedAtividades.length === atividadesExibidas.length) {
      setSelectedAtividades([])
    } else {
      setSelectedAtividades(atividadesExibidas.map(a => a.id))
    }
  }

  const handleDeleteSelected = async () => {
    if (selectedAtividades.length === 0) {
      toast.error('Selecione pelo menos uma atividade')
      return
    }

    try {
      await setAtividades(prev => prev.filter(atividade => !selectedAtividades.includes(atividade.id)))
      toast.success(`${selectedAtividades.length} atividades excluídas com sucesso!`)
      setSelectedAtividades([])
    } catch (error) {
      toast.error('Erro ao excluir atividades')
    }
  }

  const getTurmaInfo = (turmaId: string) => {
    const turma = turmas.find(t => t.id === turmaId)
    return turma ? `${turma.nome} - ${turma.etapa}ª Etapa` : 'Turma não encontrada'
  }

  const getTipoBadgeVariant = (tipo: string) => {
    return tipo === 'comum' ? 'default' : 'secondary'
  }

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Atividades</h1>
          <p className="text-muted-foreground">
            Gerencie as atividades do sistema
          </p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}>
              <Plus className="w-4 h-4 mr-2" />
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
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="nome">Nome da Atividade *</Label>
                  <Input
                    id="nome"
                    value={formData.nome}
                    onChange={(e) => setFormData(prev => ({ ...prev, nome: e.target.value }))}
                    placeholder="Digite o nome da atividade"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="tipo">Tipo *</Label>
                  <Select 
                    value={formData.tipo} 
                    onValueChange={(value: 'comum' | 'participacao') => 
                      setFormData(prev => ({ ...prev, tipo: value }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o tipo" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="comum">Atividade Comum</SelectItem>
                      <SelectItem value="participacao">Atividade de Participação</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="pontosTotais">Pontos Totais *</Label>
                  <Input
                    id="pontosTotais"
                    type="number"
                    min="0"
                    step="0.1"
                    value={formData.pontosTotais}
                    onChange={(e) => setFormData(prev => ({ ...prev, pontosTotais: parseFloat(e.target.value) || 0 }))}
                    placeholder="0"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="etapa">Etapa *</Label>
                  <Select 
                    value={formData.etapa.toString()} 
                    onValueChange={(value) => setFormData(prev => ({ ...prev, etapa: parseInt(value) }))}
                  >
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
                  <Label htmlFor="turmaId">Turma *</Label>
                  <Select 
                    value={formData.turmaId} 
                    onValueChange={(value) => setFormData(prev => ({ ...prev, turmaId: value }))}
                  >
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
              </div>

              {formData.tipo === 'participacao' && (
                <div className="border rounded-lg p-4 space-y-4">
                  <h4 className="font-medium">Configurações de Participação</h4>
                  
                  <div>
                    <Label htmlFor="diaSemana">Dia da Semana *</Label>
                    <Select 
                      value={formData.diaSemana} 
                      onValueChange={(value) => {
                        setFormData(prev => ({ ...prev, diaSemana: value }))
                        // Recalcular aulas quando dia da semana mudar
                        if (formData.dataInicio && formData.dataFim) {
                          const aulas = calcularQuantidadeAulas(formData.dataInicio, formData.dataFim, value)
                          setFormData(prev => ({ ...prev, quantidadeAulas: aulas }))
                        }
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione o dia" />
                      </SelectTrigger>
                      <SelectContent>
                        {diasSemana.map(dia => (
                          <SelectItem key={dia.value} value={dia.value}>
                            {dia.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Data Inicial *</Label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button variant="outline" className="w-full justify-start">
                            <CalendarIcon className="w-4 h-4 mr-2" />
                            {formData.dataInicio ? format(formData.dataInicio, "dd/MM/yyyy", { locale: ptBR }) : "Selecionar data"}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent>
                          <Calendar
                            mode="single"
                            selected={formData.dataInicio}
                            onSelect={(date) => {
                              setFormData(prev => ({ ...prev, dataInicio: date }))
                              // Recalcular aulas quando data inicial mudar
                              if (date && formData.dataFim && formData.diaSemana) {
                                const aulas = calcularQuantidadeAulas(date, formData.dataFim, formData.diaSemana)
                                setFormData(prev => ({ ...prev, quantidadeAulas: aulas }))
                              }
                            }}
                            locale={ptBR}
                          />
                        </PopoverContent>
                      </Popover>
                    </div>

                    <div>
                      <Label>Data Final *</Label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button variant="outline" className="w-full justify-start">
                            <CalendarIcon className="w-4 h-4 mr-2" />
                            {formData.dataFim ? format(formData.dataFim, "dd/MM/yyyy", { locale: ptBR }) : "Selecionar data"}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent>
                          <Calendar
                            mode="single"
                            selected={formData.dataFim}
                            onSelect={(date) => {
                              setFormData(prev => ({ ...prev, dataFim: date }))
                              // Recalcular aulas quando data final mudar
                              if (formData.dataInicio && date && formData.diaSemana) {
                                const aulas = calcularQuantidadeAulas(formData.dataInicio, date, formData.diaSemana)
                                setFormData(prev => ({ ...prev, quantidadeAulas: aulas }))
                              }
                            }}
                            locale={ptBR}
                          />
                        </PopoverContent>
                      </Popover>
                    </div>
                  </div>

                  <div>
                    <Label>Quantidade de Aulas Calculada</Label>
                    <Input
                      value={formData.quantidadeAulas}
                      readOnly
                      className="bg-muted"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Calculado automaticamente baseado nas datas e dia da semana
                    </p>
                  </div>
                </div>
              )}

              <div className="flex gap-2 pt-4">
                <Button type="submit" className="flex-1">
                  {editingAtividade ? 'Atualizar' : 'Criar'}
                </Button>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsDialogOpen(false)}
                >
                  Cancelar
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filtros */}
      <div className="flex gap-4">
        <div className="flex-1">
          <Input
            placeholder="Buscar atividades..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="w-64">
          <Select value={selectedTurmaId} onValueChange={setSelectedTurmaId}>
            <SelectTrigger>
              <SelectValue placeholder="Todas as turmas" />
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
      </div>

      {/* Mostrar atividades apenas se uma turma for selecionada */}
      {selectedTurmaId ? (
        <>
          {/* Controles de seleção */}
          {atividadesExibidas.length > 0 && (
            <div className="flex items-center gap-4 p-4 bg-muted rounded-lg">
              <div className="flex items-center gap-2">
                <Checkbox
                  checked={selectedAtividades.length === atividadesExibidas.length && atividadesExibidas.length > 0}
                  onCheckedChange={handleSelectAll}
                />
                <span className="text-sm">
                  Selecionar todas ({selectedAtividades.length}/{atividadesExibidas.length})
                </span>
              </div>
              
              {selectedAtividades.length > 0 && (
                <Button 
                  variant="destructive" 
                  size="sm"
                  onClick={handleDeleteSelected}
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Excluir Selecionadas ({selectedAtividades.length})
                </Button>
              )}
            </div>
          )}

          {/* Lista de atividades */}
          {atividadesExibidas.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {atividadesExibidas.map((atividade) => (
                <Card key={atividade.id} className="hover:shadow-md transition-shadow">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Checkbox
                          checked={selectedAtividades.includes(atividade.id)}
                          onCheckedChange={() => handleSelectAtividade(atividade.id)}
                        />
                        <CardTitle className="text-lg flex items-center gap-2">
                          <ClipboardText className="w-5 h-5" />
                          {atividade.nome}
                        </CardTitle>
                      </div>
                      <div className="flex gap-1">
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => handleDuplicate(atividade)}
                          title="Duplicar atividade"
                        >
                          <Copy className="w-4 h-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => handleEdit(atividade)}
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => handleDelete(atividade.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Tipo:</span>
                      <Badge variant={getTipoBadgeVariant(atividade.tipo)}>
                        {atividade.tipo === 'comum' ? 'Comum' : 'Participação'}
                      </Badge>
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Etapa:</span>
                      <Badge variant="outline">{atividade.etapa}ª Etapa</Badge>
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Pontos:</span>
                      <span className="font-medium">{atividade.pontosTotais}</span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Turma:</span>
                      <span className="text-sm font-medium">
                        {turmas.find(t => t.id === atividade.turmaId)?.nome}
                      </span>
                    </div>

                    {atividade.tipo === 'participacao' && (
                      <>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-muted-foreground">Aulas:</span>
                          <span className="font-medium">{atividade.quantidadeAulas}</span>
                        </div>
                        
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-muted-foreground">Dia:</span>
                          <span className="text-sm">
                            {diasSemana.find(d => d.value === atividade.diaSemana)?.label}
                          </span>
                        </div>

                        {atividade.dataInicio && atividade.dataFim && (
                          <div className="pt-2 border-t">
                            <p className="text-xs text-muted-foreground">
                              {format(new Date(atividade.dataInicio), "dd/MM/yyyy", { locale: ptBR })} até {format(new Date(atividade.dataFim), "dd/MM/yyyy", { locale: ptBR })}
                            </p>
                          </div>
                        )}
                      </>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="text-center py-8">
                <ClipboardText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">Nenhuma atividade encontrada</h3>
                <p className="text-muted-foreground mb-4">
                  {searchTerm ? 'Nenhuma atividade corresponde aos critérios de busca.' : 'Esta turma não possui atividades cadastradas.'}
                </p>
                {!searchTerm && (
                  <Button onClick={() => setIsDialogOpen(true)}>
                    <Plus className="w-4 h-4 mr-2" />
                    Criar primeira atividade
                  </Button>
                )}
              </CardContent>
            </Card>
          )}
        </>
      ) : (
        <Card>
          <CardContent className="text-center py-12">
            <Users className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-xl font-medium mb-2">Selecione uma turma</h3>
            <p className="text-muted-foreground">
              Escolha uma turma no filtro acima para visualizar e gerenciar as atividades.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}