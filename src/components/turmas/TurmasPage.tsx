import { useState } from 'react'
import { useKV } from '@github/spark/hooks'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { Plus, Pencil, Trash2, Users } from '@phosphor-icons/react'
import { User } from '../../App'

interface TurmasPageProps {
  user: User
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

export function TurmasPage({ user }: TurmasPageProps) {
  const [turmas, setTurmas] = useKV<Turma[]>('turmas', [])
  const [professores] = useKV('professores', [])
  const [alunos] = useKV('alunos', [])
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingTurma, setEditingTurma] = useState<Turma | null>(null)
  const [searchTerm, setSearchTerm] = useState('')

  const [formData, setFormData] = useState({
    nome: '',
    ano: '',
    periodo: 'Manhã' as const,
    professorId: ''
  })

  // Função para calcular o número de alunos por turma
  const getAlunosPorTurma = (turmaId: string) => {
    return alunos.filter((aluno: any) => aluno.turmaId === turmaId).length
  }

  // Atualizar as turmas com o contador de alunos dinâmico
  const turmasComContador = turmas.map(turma => ({
    ...turma,
    totalAlunos: getAlunosPorTurma(turma.id)
  }))

  if (user.role !== 'ADM') {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">Acesso negado. Apenas administradores podem gerenciar turmas.</p>
      </div>
    )
  }

  const resetForm = () => {
    setFormData({
      nome: '',
      ano: '',
      periodo: 'Manhã',
      professorId: ''
    })
    setEditingTurma(null)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    const professorSelecionado = professores.find((p: any) => p.id === formData.professorId)
    
    if (editingTurma) {
      setTurmas((currentTurmas) =>
        currentTurmas.map((turma) =>
          turma.id === editingTurma.id
            ? {
                ...turma,
                ...formData,
                professorId: formData.professorId || undefined,
                professorNome: professorSelecionado?.nome || ''
              }
            : turma
        )
      )
      toast.success('Turma atualizada com sucesso!')
    } else {
      const novaTurma: Turma = {
        id: Date.now().toString(),
        ...formData,
        professorId: formData.professorId || undefined,
        professorNome: professorSelecionado?.nome || '',
        totalAlunos: 0
      }
      
      setTurmas((currentTurmas) => [...currentTurmas, novaTurma])
      toast.success('Turma criada com sucesso!')
    }
    
    setIsDialogOpen(false)
    resetForm()
  }

  const handleEdit = (turma: Turma) => {
    setEditingTurma(turma)
    setFormData({
      nome: turma.nome,
      ano: turma.ano,
      periodo: turma.periodo,
      professorId: turma.professorId || ''
    })
    setIsDialogOpen(true)
  }

  const handleDelete = (id: string) => {
    if (confirm('Tem certeza que deseja excluir esta turma?')) {
      setTurmas((currentTurmas) => currentTurmas.filter((turma) => turma.id !== id))
      toast.success('Turma excluída com sucesso!')
    }
  }

  const filteredTurmas = turmasComContador.filter((turma) =>
    turma.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
    turma.ano.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Turmas</h1>
          <p className="text-muted-foreground">Gerencie as turmas da escola</p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}>
              <Plus className="mr-2 h-4 w-4" />
              Nova Turma
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingTurma ? 'Editar Turma' : 'Nova Turma'}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="nome">Nome da Turma</Label>
                <Input
                  id="nome"
                  value={formData.nome}
                  onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                  placeholder="Ex: 9º Ano A"
                  required
                />
              </div>
              
              <div>
                <Label htmlFor="ano">Ano Letivo</Label>
                <Input
                  id="ano"
                  value={formData.ano}
                  onChange={(e) => setFormData({ ...formData, ano: e.target.value })}
                  placeholder="Ex: 2024"
                  required
                />
              </div>
              
              <div>
                <Label htmlFor="periodo">Período</Label>
                <Select value={formData.periodo} onValueChange={(value: any) => setFormData({ ...formData, periodo: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o período" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Manhã">Manhã</SelectItem>
                    <SelectItem value="Tarde">Tarde</SelectItem>
                    <SelectItem value="Noite">Noite</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label htmlFor="professor">Professor Responsável</Label>
                <Select value={formData.professorId || "none"} onValueChange={(value) => setFormData({ ...formData, professorId: value === "none" ? "" : value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione um professor" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Nenhum professor</SelectItem>
                    {professores.map((professor: any) => (
                      <SelectItem key={professor.id} value={professor.id || `prof-${professor.nome}`}>
                        {professor.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="flex justify-end gap-2 pt-4">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit">
                  {editingTurma ? 'Atualizar' : 'Criar'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex-1">
          <Input
            placeholder="Buscar turmas..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredTurmas.map((turma) => (
          <Card key={turma.id}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">{turma.nome}</CardTitle>
                <Badge variant="outline">{turma.periodo}</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 mb-4">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">Ano:</span>
                  <span className="text-sm font-medium">{turma.ano}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">{turma.totalAlunos} alunos</span>
                </div>
                {turma.professorNome && (
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">Professor:</span>
                    <span className="text-sm font-medium">{turma.professorNome}</span>
                  </div>
                )}
              </div>
              
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleEdit(turma)}
                  className="flex-1"
                >
                  <Pencil className="h-4 w-4 mr-1" />
                  Editar
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleDelete(turma.id)}
                  className="text-destructive hover:bg-destructive hover:text-destructive-foreground"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredTurmas.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-8">
            <Users className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground text-center">
              {searchTerm ? 'Nenhuma turma encontrada' : 'Nenhuma turma cadastrada'}
            </p>
            {!searchTerm && (
              <p className="text-sm text-muted-foreground mt-2">
                Clique em "Nova Turma" para começar
              </p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}