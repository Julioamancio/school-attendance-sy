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
import { toast } from 'sonner'
import { Plus, Pencil, Trash2, ClipboardText } from '@phosphor-icons/react'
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

interface Turma {
  id: string
  nome: string
  ano: string
  periodo: 'Manhã' | 'Tarde' | 'Noite'
  professorId?: string
  professorNome?: string
  totalAlunos: number
}

export function AtividadesPage({ user }: AtividadesPageProps) {
  const [atividades, setAtividades] = useKV<Atividade[]>('atividades', [])
  const [turmas] = useKV<Turma[]>('turmas', [])
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingAtividade, setEditingAtividade] = useState<Atividade | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedTurmaId, setSelectedTurmaId] = useState<string>('')

  const [formData, setFormData] = useState({
    nome: '',
    descricao: '',
    turmaId: '',
    tipo: 'Participação' as const,
    valorTotal: 10,
    etapa: 1,
    quantidadeAulas: 5,
    diaSemana: 'Segunda',
    dataInicial: '',
    dataFinal: ''
  })

  // Filtrar turmas baseado no papel do usuário
  const turmasFiltered = user.role === 'PROFESSOR' 
    ? turmas.filter(t => user.turmasVinculadas?.includes(t.id))
    : turmas

  // Filtrar atividades
  const atividadesFiltered = atividades
    .filter(atividade => {
      const matchesSearch = atividade.nome.toLowerCase().includes(searchTerm.toLowerCase())
      const matchesTurma = selectedTurmaId === '' || atividade.turmaId === selectedTurmaId
      const matchesUser = user.role === 'ADM' || atividade.professorId === user.id
      return matchesSearch && matchesTurma && matchesUser
    })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.nome || !formData.turmaId || !formData.dataInicial || !formData.dataFinal) {
      toast.error('Preencha todos os campos obrigatórios')
      return
    }

    try {
      const turma = turmas.find(t => t.id === formData.turmaId)
      
      if (editingAtividade) {
        // Editar atividade existente
        await setAtividades(current => 
          current.map(atividade => 
            atividade.id === editingAtividade.id 
              ? {
                  ...atividade,
                  nome: formData.nome,
                  descricao: formData.descricao,
                  turmaId: formData.turmaId,
                  turmaNome: turma?.nome || '',
                  tipo: formData.tipo,
                  valorTotal: formData.valorTotal,
                  etapa: formData.etapa,
                  quantidadeAulas: formData.quantidadeAulas,
                  diaSemana: formData.diaSemana,
                  dataInicial: formData.dataInicial,
                  dataFinal: formData.dataFinal
                }
              : atividade
          )
        )
        toast.success('Atividade atualizada com sucesso!')
      } else {
        // Criar nova atividade
        const novaAtividade: Atividade = {
          id: `atividade_${Date.now()}`,
          nome: formData.nome,
          descricao: formData.descricao,
          turmaId: formData.turmaId,
          turmaNome: turma?.nome || '',
          tipo: formData.tipo,
          valorTotal: formData.valorTotal,
          etapa: formData.etapa,
          quantidadeAulas: formData.quantidadeAulas,
          diaSemana: formData.diaSemana,
          dataInicial: formData.dataInicial,
          dataFinal: formData.dataFinal,
          professorId: user.id,
          professorNome: user.name,
          createdAt: new Date().toISOString()
        }

        await setAtividades(current => [...current, novaAtividade])
        toast.success('Atividade criada com sucesso!')
      }

      resetForm()
      setIsDialogOpen(false)
    } catch (error) {
      console.error('Erro ao salvar atividade:', error)
      toast.error('Erro ao salvar atividade')
    }
  }

  const handleEdit = (atividade: Atividade) => {
    setEditingAtividade(atividade)
    setFormData({
      nome: atividade.nome,
      descricao: atividade.descricao,
      turmaId: atividade.turmaId,
      tipo: atividade.tipo,
      valorTotal: atividade.valorTotal,
      etapa: atividade.etapa,
      quantidadeAulas: atividade.quantidadeAulas,
      diaSemana: atividade.diaSemana,
      dataInicial: atividade.dataInicial,
      dataFinal: atividade.dataFinal
    })
    setIsDialogOpen(true)
  }

  const handleDelete = async (atividadeId: string) => {
    try {
      await setAtividades(current => current.filter(a => a.id !== atividadeId))
      toast.success('Atividade excluída com sucesso!')
    } catch (error) {
      console.error('Erro ao excluir atividade:', error)
      toast.error('Erro ao excluir atividade')
    }
  }

  const resetForm = () => {
    setFormData({
      nome: '',
      descricao: '',
      turmaId: '',
      tipo: 'Participação',
      valorTotal: 10,
      etapa: 1,
      quantidadeAulas: 5,
      diaSemana: 'Segunda',
      dataInicial: '',
      dataFinal: ''
    })
    setEditingAtividade(null)
  }

  const handleDialogClose = () => {
    setIsDialogOpen(false)
    setTimeout(resetForm, 300)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <ClipboardText className="w-8 h-8 text-primary" />
          <div>
            <h1 className="text-2xl font-bold text-foreground">Gerenciar Atividades</h1>
            <p className="text-muted-foreground">Cadastre e organize as atividades das turmas</p>
          </div>
        </div>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => resetForm()}>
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
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="nome">Nome da Atividade</Label>
                  <Input
                    id="nome"
                    value={formData.nome}
                    onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                    placeholder="Ex: Prova de Matemática"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="turma">Turma</Label>
                  <Select value={formData.turmaId} onValueChange={(value) => 
                    setFormData({ ...formData, turmaId: value })
                  }>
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
              </div>

              <div className="space-y-2">
                <Label htmlFor="descricao">Descrição</Label>
                <Textarea
                  id="descricao"
                  value={formData.descricao}
                  onChange={(e) => setFormData({ ...formData, descricao: e.target.value })}
                  placeholder="Descrição da atividade..."
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="tipo">Tipo de Atividade</Label>
                  <Select value={formData.tipo} onValueChange={(value: 'Comum' | 'Participação') => 
                    setFormData({ ...formData, tipo: value })
                  }>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Participação">Participação</SelectItem>
                      <SelectItem value="Comum">Comum</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="valorTotal">Valor Total (pontos)</Label>
                  <Input
                    id="valorTotal"
                    type="number"
                    min="1"
                    max="100"
                    value={formData.valorTotal}
                    onChange={(e) => setFormData({ ...formData, valorTotal: Number(e.target.value) })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="etapa">Etapa</Label>
                  <Select value={formData.etapa.toString()} onValueChange={(value) => 
                    setFormData({ ...formData, etapa: Number(value) })
                  }>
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
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="quantidadeAulas">Quantidade de Aulas</Label>
                  <Input
                    id="quantidadeAulas"
                    type="number"
                    min="1"
                    max="50"
                    value={formData.quantidadeAulas}
                    onChange={(e) => setFormData({ ...formData, quantidadeAulas: Number(e.target.value) })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="dataInicial">Data Inicial</Label>
                  <Input
                    id="dataInicial"
                    type="date"
                    value={formData.dataInicial}
                    onChange={(e) => setFormData({ ...formData, dataInicial: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="dataFinal">Data Final</Label>
                  <Input
                    id="dataFinal"
                    type="date"
                    value={formData.dataFinal}
                    onChange={(e) => setFormData({ ...formData, dataFinal: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <Button type="button" variant="outline" onClick={handleDialogClose}>
                  Cancelar
                </Button>
                <Button type="submit">
                  {editingAtividade ? 'Atualizar' : 'Criar'} Atividade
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
        <Select value={selectedTurmaId} onValueChange={setSelectedTurmaId}>
          <SelectTrigger className="w-64">
            <SelectValue placeholder="Filtrar por turma" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">Todas as Turmas</SelectItem>
            {turmasFiltered.map((turma) => (
              <SelectItem key={turma.id} value={turma.id}>
                {turma.nome} - {turma.ano}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-lg">
                <ClipboardText className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{atividadesFiltered.length}</p>
                <p className="text-sm text-muted-foreground">Atividades</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <ClipboardText className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {atividadesFiltered.filter(a => a.tipo === 'Participação').length}
                </p>
                <p className="text-sm text-muted-foreground">Participação</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <ClipboardText className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {atividadesFiltered.filter(a => a.tipo === 'Comum').length}
                </p>
                <p className="text-sm text-muted-foreground">Comum</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Atividades List */}
      <Card>
        <CardHeader>
          <CardTitle>Atividades Cadastradas</CardTitle>
        </CardHeader>
        <CardContent>
          {atividadesFiltered.length > 0 ? (
            <div className="space-y-4">
              {atividadesFiltered.map((atividade) => (
                <div
                  key={atividade.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="font-semibold">{atividade.nome}</h3>
                      <Badge variant={atividade.tipo === 'Participação' ? 'default' : 'secondary'}>
                        {atividade.tipo}
                      </Badge>
                      <Badge variant="outline">Etapa {atividade.etapa}</Badge>
                    </div>
                    
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span>📚 {atividade.turmaNome}</span>
                      <span>🎯 {atividade.valorTotal} pts</span>
                      <span>📅 {atividade.quantidadeAulas} aulas</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEdit(atividade)}
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDelete(atividade.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <ClipboardText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">Nenhuma atividade encontrada</h3>
              <p className="text-muted-foreground mb-4">
                {searchTerm || selectedTurmaId 
                  ? 'Tente ajustar seus filtros' 
                  : 'Comece criando sua primeira atividade'
                }
              </p>
              {!searchTerm && !selectedTurmaId && (
                <Button onClick={() => setIsDialogOpen(true)}>
                  <Plus className="w-4 h-4 mr-2" />
                  Criar Primeira Atividade
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}