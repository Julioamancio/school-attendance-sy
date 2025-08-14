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
import { Plus, Pencil, Trash2, ClipboardText, Calendar, Clock } from '@phosphor-icons/react'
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
  tipo: 'Prova' | 'Trabalho' | 'Seminário' | 'Exercício' | 'Projeto'
  data: string
  professorId: string
  professorNome: string
  aulasNecessarias: number
  aulasPrevistas: number
  pontosMaximos: number
}

export function AtividadesPage({ user }: AtividadesPageProps) {
  const [atividades, setAtividades] = useKV<Atividade[]>('atividades', [])
  const [turmas] = useKV('turmas', [])
  const [professores] = useKV('professores', [])
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingAtividade, setEditingAtividade] = useState<Atividade | null>(null)
  const [searchTerm, setSearchTerm] = useState('')

  const [formData, setFormData] = useState({
    nome: '',
    descricao: '',
    turmaId: 'selecionar',
    tipo: 'Prova' as const,
    data: '',
    aulasNecessarias: 1,
    aulasPrevistas: 4,
    pontosMaximos: 10
  })

  const resetForm = () => {
    setFormData({
      nome: '',
      descricao: '',
      turmaId: 'selecionar',
      tipo: 'Prova',
      data: '',
      aulasNecessarias: 1,
      aulasPrevistas: 4,
      pontosMaximos: 10
    })
    setEditingAtividade(null)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    if (formData.turmaId === 'selecionar') {
      toast.error('Por favor, selecione uma turma')
      return
    }
    
    const turmaSelecionada = turmas.find((t: any) => t.id === formData.turmaId)
    const professor = user.role === 'ADM' 
      ? professores.find((p: any) => p.id === turmaSelecionada?.professorId)
      : { id: user.id, nome: user.name }
    
    if (editingAtividade) {
      setAtividades((currentAtividades) =>
        currentAtividades.map((atividade) =>
          atividade.id === editingAtividade.id
            ? {
                ...atividade,
                ...formData,
                turmaNome: turmaSelecionada?.nome || '',
                professorId: professor?.id || user.id,
                professorNome: professor?.nome || user.name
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
        professorNome: professor?.nome || user.name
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
      data: atividade.data,
      aulasNecessarias: atividade.aulasNecessarias,
      aulasPrevistas: atividade.aulasPrevistas,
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

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Atividades</h1>
          <p className="text-muted-foreground">
            {user.role === 'ADM' ? 'Gerencie todas as atividades da escola' : 'Gerencie suas atividades'}
          </p>
        </div>
        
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
                    <SelectItem value="selecionar" disabled>Selecione uma turma</SelectItem>
                    {turmasDisponiveis.map((turma: any) => (
                      <SelectItem key={turma.id} value={turma.id}>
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
                    <SelectItem value="Prova">Prova</SelectItem>
                    <SelectItem value="Trabalho">Trabalho</SelectItem>
                    <SelectItem value="Seminário">Seminário</SelectItem>
                    <SelectItem value="Exercício">Exercício</SelectItem>
                    <SelectItem value="Projeto">Projeto</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label htmlFor="data">Data da Atividade</Label>
                <Input
                  id="data"
                  type="date"
                  value={formData.data}
                  onChange={(e) => setFormData({ ...formData, data: e.target.value })}
                  required
                />
              </div>
              
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label htmlFor="aulasNecessarias">Aulas Necessárias</Label>
                  <Input
                    id="aulasNecessarias"
                    type="number"
                    min={1}
                    value={formData.aulasNecessarias}
                    onChange={(e) => setFormData({ ...formData, aulasNecessarias: parseInt(e.target.value) })}
                    required
                  />
                </div>
                
                <div>
                  <Label htmlFor="aulasPrevistas">Aulas Previstas</Label>
                  <Input
                    id="aulasPrevistas"
                    type="number"
                    min={1}
                    value={formData.aulasPrevistas}
                    onChange={(e) => setFormData({ ...formData, aulasPrevistas: parseInt(e.target.value) })}
                    required
                  />
                </div>
              </div>
              
              <div>
                <Label htmlFor="pontosMaximos">Pontos Máximos</Label>
                <Input
                  id="pontosMaximos"
                  type="number"
                  min={1}
                  max={10}
                  value={formData.pontosMaximos}
                  onChange={(e) => setFormData({ ...formData, pontosMaximos: parseInt(e.target.value) })}
                  required
                />
              </div>
              
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit">
                  {editingAtividade ? 'Atualizar' : 'Criar'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex-1">
          <Input
            placeholder="Buscar atividades..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredAtividades.map((atividade) => {
          const dataFormatada = new Date(atividade.data).toLocaleDateString('pt-BR')
          const porcentagemConclusao = (atividade.aulasNecessarias / atividade.aulasPrevistas) * 100
          
          return (
            <Card key={atividade.id}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">{atividade.nome}</CardTitle>
                  <Badge variant={
                    atividade.tipo === 'Prova' ? 'default' :
                    atividade.tipo === 'Trabalho' ? 'secondary' :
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
                    <span className="text-sm">{dataFormatada}</span>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">
                      {atividade.aulasNecessarias}/{atividade.aulasPrevistas} aulas
                    </span>
                  </div>
                  
                  <div className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span>Progresso esperado:</span>
                      <span>{porcentagemConclusao.toFixed(0)}%</span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2">
                      <div 
                        className="bg-primary h-2 rounded-full transition-all duration-300"
                        style={{ width: `${Math.min(porcentagemConclusao, 100)}%` }}
                      />
                    </div>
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

      {filteredAtividades.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-8">
            <ClipboardText className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground text-center">
              {searchTerm ? 'Nenhuma atividade encontrada' : 'Nenhuma atividade cadastrada'}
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
  )
}