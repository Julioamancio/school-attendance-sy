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

interface Professor {
  id: string
  nome: string
  email: string
  disciplina: string
  turmasVinculadas: string[]
  telefone: string
  createdAt: string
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

export function TurmasPage({ user }: TurmasPageProps) {
  const [turmas, setTurmas] = useKV<Turma[]>('turmas', [])
  const [professores] = useKV<Professor[]>('professores', [])
  const [alunos] = useKV<Aluno[]>('alunos', [])
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingTurma, setEditingTurma] = useState<Turma | null>(null)
  const [searchTerm, setSearchTerm] = useState('')

  const [formData, setFormData] = useState({
    nome: '',
    ano: '',
    periodo: 'Manhã' as const,
    professorId: ''
  })

  // Calcular o número de alunos por turma
  const getAlunosPorTurma = (turmaId: string) => {
    return alunos.filter(aluno => aluno.turmaId === turmaId).length
  }

  // Filtrar turmas com base na busca
  const turmasFiltered = turmas.filter(turma =>
    turma.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
    turma.ano.toLowerCase().includes(searchTerm.toLowerCase()) ||
    turma.periodo.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.nome || !formData.ano) {
      toast.error('Preencha todos os campos obrigatórios')
      return
    }

    try {
      const professor = professores.find(p => p.id === formData.professorId)
      
      if (editingTurma) {
        // Editar turma existente
        await setTurmas(current => 
          current.map(turma => 
            turma.id === editingTurma.id 
              ? {
                  ...turma,
                  nome: formData.nome,
                  ano: formData.ano,
                  periodo: formData.periodo,
                  professorId: formData.professorId || undefined,
                  professorNome: professor?.nome || undefined,
                  totalAlunos: getAlunosPorTurma(turma.id)
                }
              : turma
          )
        )
        toast.success('Turma atualizada com sucesso!')
      } else {
        // Criar nova turma
        const novaTurma: Turma = {
          id: `turma_${Date.now()}`,
          nome: formData.nome,
          ano: formData.ano,
          periodo: formData.periodo,
          professorId: formData.professorId || undefined,
          professorNome: professor?.nome || undefined,
          totalAlunos: 0
        }

        await setTurmas(current => [...current, novaTurma])
        toast.success('Turma criada com sucesso!')
      }

      resetForm()
      setIsDialogOpen(false)
    } catch (error) {
      console.error('Erro ao salvar turma:', error)
      toast.error('Erro ao salvar turma')
    }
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

  const handleDelete = async (turmaId: string) => {
    try {
      await setTurmas(current => current.filter(t => t.id !== turmaId))
      toast.success('Turma excluída com sucesso!')
    } catch (error) {
      console.error('Erro ao excluir turma:', error)
      toast.error('Erro ao excluir turma')
    }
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

  const handleDialogClose = () => {
    setIsDialogOpen(false)
    setTimeout(resetForm, 300) // Delay to avoid visual glitch
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Users className="w-8 h-8 text-primary" />
          <div>
            <h1 className="text-2xl font-bold text-foreground">Gerenciar Turmas</h1>
            <p className="text-muted-foreground">Cadastre e organize as turmas da escola</p>
          </div>
        </div>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => resetForm()}>
              <Plus className="w-4 h-4 mr-2" />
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
              <div className="space-y-2">
                <Label htmlFor="nome">Nome da Turma</Label>
                <Input
                  id="nome"
                  value={formData.nome}
                  onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                  placeholder="Ex: 3º Ano A"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="ano">Ano Letivo</Label>
                <Input
                  id="ano"
                  value={formData.ano}
                  onChange={(e) => setFormData({ ...formData, ano: e.target.value })}
                  placeholder="Ex: 2024"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="periodo">Período</Label>
                <Select value={formData.periodo} onValueChange={(value: 'Manhã' | 'Tarde' | 'Noite') => 
                  setFormData({ ...formData, periodo: value })
                }>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Manhã">Manhã</SelectItem>
                    <SelectItem value="Tarde">Tarde</SelectItem>
                    <SelectItem value="Noite">Noite</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="professor">Professor Responsável (Opcional)</Label>
                <Select value={formData.professorId} onValueChange={(value) => 
                  setFormData({ ...formData, professorId: value })
                }>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione um professor" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">Nenhum professor</SelectItem>
                    {professores.map((professor) => (
                      <SelectItem key={professor.id} value={professor.id}>
                        {professor.nome} - {professor.disciplina}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <Button type="button" variant="outline" onClick={handleDialogClose}>
                  Cancelar
                </Button>
                <Button type="submit">
                  {editingTurma ? 'Atualizar' : 'Criar'} Turma
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search */}
      <div className="flex gap-4">
        <div className="flex-1">
          <Input
            placeholder="Buscar turmas..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Users className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{turmas.length}</p>
                <p className="text-sm text-muted-foreground">Total de Turmas</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <Users className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{alunos.length}</p>
                <p className="text-sm text-muted-foreground">Total de Alunos</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Users className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {turmas.reduce((acc, turma) => acc + getAlunosPorTurma(turma.id), 0)}
                </p>
                <p className="text-sm text-muted-foreground">Alunos Matriculados</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Turmas List */}
      <Card>
        <CardHeader>
          <CardTitle>Turmas Cadastradas</CardTitle>
        </CardHeader>
        <CardContent>
          {turmasFiltered.length > 0 ? (
            <div className="space-y-4">
              {turmasFiltered.map((turma) => (
                <div
                  key={turma.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="font-semibold">{turma.nome}</h3>
                      <Badge variant="outline">{turma.periodo}</Badge>
                      <Badge variant="secondary">{turma.ano}</Badge>
                    </div>
                    
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span>👥 {getAlunosPorTurma(turma.id)} alunos</span>
                      {turma.professorNome && (
                        <span>👨‍🏫 {turma.professorNome}</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEdit(turma)}
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDelete(turma.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">Nenhuma turma encontrada</h3>
              <p className="text-muted-foreground mb-4">
                {searchTerm ? 'Tente ajustar sua busca' : 'Comece criando sua primeira turma'}
              </p>
              {!searchTerm && (
                <Button onClick={() => setIsDialogOpen(true)}>
                  <Plus className="w-4 h-4 mr-2" />
                  Criar Primeira Turma
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}