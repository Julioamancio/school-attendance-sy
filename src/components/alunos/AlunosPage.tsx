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
import { Plus, Pencil, Trash2, Student } from '@phosphor-icons/react'
import { User } from '../../App'

interface AlunosPageProps {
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
}

export function AlunosPage({ user }: AlunosPageProps) {
  const [alunos, setAlunos] = useKV<Aluno[]>('alunos', [])
  const [turmas] = useKV<Turma[]>('turmas', [])
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingAluno, setEditingAluno] = useState<Aluno | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [turmaSelecionada, setTurmaSelecionada] = useState('all')

  const [formData, setFormData] = useState({
    nome: '',
    email: '',
    turmaId: '',
    dataNascimento: '',
    responsavel: '',
    telefoneResponsavel: ''
  })

  if (user.role !== 'ADM') {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">Acesso negado. Apenas administradores podem gerenciar alunos.</p>
      </div>
    )
  }

  // Filtrar alunos
  const alunosFiltered = alunos.filter(aluno => {
    const matchesSearch = aluno.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         aluno.email.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesTurma = turmaSelecionada === 'all' || aluno.turmaId === turmaSelecionada
    return matchesSearch && matchesTurma
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.nome || !formData.email || !formData.turmaId) {
      toast.error('Preencha todos os campos obrigatórios')
      return
    }

    try {
      const turma = turmas.find(t => t.id === formData.turmaId)
      
      if (editingAluno) {
        // Editar aluno existente
        await setAlunos(current => 
          current.map(aluno => 
            aluno.id === editingAluno.id 
              ? {
                  ...aluno,
                  nome: formData.nome,
                  email: formData.email,
                  turmaId: formData.turmaId,
                  turmaNome: turma?.nome || '',
                  dataNascimento: formData.dataNascimento,
                  responsavel: formData.responsavel,
                  telefoneResponsavel: formData.telefoneResponsavel
                }
              : aluno
          )
        )
        toast.success('Aluno atualizado com sucesso!')
      } else {
        // Criar novo aluno
        const novoAluno: Aluno = {
          id: `aluno_${Date.now()}`,
          nome: formData.nome,
          email: formData.email,
          turmaId: formData.turmaId,
          turmaNome: turma?.nome || '',
          dataNascimento: formData.dataNascimento,
          responsavel: formData.responsavel,
          telefoneResponsavel: formData.telefoneResponsavel
        }

        await setAlunos(current => [...current, novoAluno])
        toast.success('Aluno criado com sucesso!')
      }

      resetForm()
      setIsDialogOpen(false)
    } catch (error) {
      console.error('Erro ao salvar aluno:', error)
      toast.error('Erro ao salvar aluno')
    }
  }

  const handleEdit = (aluno: Aluno) => {
    setEditingAluno(aluno)
    setFormData({
      nome: aluno.nome,
      email: aluno.email,
      turmaId: aluno.turmaId,
      dataNascimento: aluno.dataNascimento,
      responsavel: aluno.responsavel,
      telefoneResponsavel: aluno.telefoneResponsavel
    })
    setIsDialogOpen(true)
  }

  const handleDelete = async (alunoId: string) => {
    try {
      await setAlunos(current => current.filter(a => a.id !== alunoId))
      toast.success('Aluno excluído com sucesso!')
    } catch (error) {
      console.error('Erro ao excluir aluno:', error)
      toast.error('Erro ao excluir aluno')
    }
  }

  const resetForm = () => {
    setFormData({
      nome: '',
      email: '',
      turmaId: '',
      dataNascimento: '',
      responsavel: '',
      telefoneResponsavel: ''
    })
    setEditingAluno(null)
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
          <Student className="w-8 h-8 text-primary" />
          <div>
            <h1 className="text-2xl font-bold text-foreground">Gerenciar Alunos</h1>
            <p className="text-muted-foreground">Cadastre e organize os alunos da escola</p>
          </div>
        </div>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => resetForm()}>
              <Plus className="w-4 h-4 mr-2" />
              Novo Aluno
            </Button>
          </DialogTrigger>
          
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>
                {editingAluno ? 'Editar Aluno' : 'Novo Aluno'}
              </DialogTitle>
            </DialogHeader>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="nome">Nome Completo</Label>
                <Input
                  id="nome"
                  value={formData.nome}
                  onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                  placeholder="Nome do aluno"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="email@exemplo.com"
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
                    {turmas.map((turma) => (
                      <SelectItem key={turma.id} value={turma.id}>
                        {turma.nome} - {turma.ano} ({turma.periodo})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="dataNascimento">Data de Nascimento</Label>
                <Input
                  id="dataNascimento"
                  type="date"
                  value={formData.dataNascimento}
                  onChange={(e) => setFormData({ ...formData, dataNascimento: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="responsavel">Responsável</Label>
                <Input
                  id="responsavel"
                  value={formData.responsavel}
                  onChange={(e) => setFormData({ ...formData, responsavel: e.target.value })}
                  placeholder="Nome do responsável"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="telefone">Telefone do Responsável</Label>
                <Input
                  id="telefone"
                  value={formData.telefoneResponsavel}
                  onChange={(e) => setFormData({ ...formData, telefoneResponsavel: e.target.value })}
                  placeholder="(11) 99999-9999"
                />
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <Button type="button" variant="outline" onClick={handleDialogClose}>
                  Cancelar
                </Button>
                <Button type="submit">
                  {editingAluno ? 'Atualizar' : 'Criar'} Aluno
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
            placeholder="Buscar alunos..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <Select value={turmaSelecionada} onValueChange={setTurmaSelecionada}>
          <SelectTrigger className="w-64">
            <SelectValue placeholder="Filtrar por turma" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas as Turmas</SelectItem>
            {turmas.map((turma) => (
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
                <Student className="w-5 h-5 text-primary" />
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
                <Student className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{alunosFiltered.length}</p>
                <p className="text-sm text-muted-foreground">Alunos Filtrados</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <Student className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{turmas.length}</p>
                <p className="text-sm text-muted-foreground">Turmas Disponíveis</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Alunos List */}
      <Card>
        <CardHeader>
          <CardTitle>Alunos Cadastrados</CardTitle>
        </CardHeader>
        <CardContent>
          {alunosFiltered.length > 0 ? (
            <div className="space-y-4">
              {alunosFiltered.map((aluno) => (
                <div
                  key={aluno.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="font-semibold">{aluno.nome}</h3>
                      <Badge variant="outline">{aluno.turmaNome}</Badge>
                    </div>
                    
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span>📧 {aluno.email}</span>
                      {aluno.responsavel && (
                        <span>👤 {aluno.responsavel}</span>
                      )}
                      {aluno.telefoneResponsavel && (
                        <span>📞 {aluno.telefoneResponsavel}</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEdit(aluno)}
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDelete(aluno.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Student className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">Nenhum aluno encontrado</h3>
              <p className="text-muted-foreground mb-4">
                {searchTerm || turmaSelecionada !== 'all' 
                  ? 'Tente ajustar seus filtros' 
                  : 'Comece criando seu primeiro aluno'
                }
              </p>
              {!searchTerm && turmaSelecionada === 'all' && (
                <Button onClick={() => setIsDialogOpen(true)}>
                  <Plus className="w-4 h-4 mr-2" />
                  Criar Primeiro Aluno
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}