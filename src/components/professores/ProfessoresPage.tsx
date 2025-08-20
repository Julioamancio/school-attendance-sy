import { useState } from 'react'
import { useKV } from '@github/spark/hooks'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { Plus, Pencil, Trash2, GraduationCap, Mail, Phone } from '@phosphor-icons/react'
import { User } from '../../App'

interface ProfessoresPageProps {
  user: User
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

export function ProfessoresPage({ user }: ProfessoresPageProps) {
  const [professores, setProfessores] = useKV<Professor[]>('professores', [])
  const [turmas] = useKV<Turma[]>('turmas', [])
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingProfessor, setEditingProfessor] = useState<Professor | null>(null)
  const [searchTerm, setSearchTerm] = useState('')

  const [formData, setFormData] = useState({
    nome: '',
    email: '',
    telefone: '',
    disciplina: ''
  })

  if (user.role !== 'ADM') {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">Acesso negado. Apenas administradores podem gerenciar professores.</p>
      </div>
    )
  }

  const resetForm = () => {
    setFormData({
      nome: '',
      email: '',
      telefone: '',
      disciplina: ''
    })
    setEditingProfessor(null)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    if (editingProfessor) {
      setProfessores((currentProfessores) =>
        currentProfessores.map((professor) =>
          professor.id === editingProfessor.id
            ? { ...professor, ...formData }
            : professor
        )
      )
      toast.success('Professor atualizado com sucesso!')
    } else {
      const novoProfessor: Professor = {
        id: Date.now().toString(),
        ...formData,
        turmasVinculadas: []
      }
      
      setProfessores((currentProfessores) => [...currentProfessores, novoProfessor])
      toast.success('Professor criado com sucesso!')
    }
    
    setIsDialogOpen(false)
    resetForm()
  }

  const handleEdit = (professor: Professor) => {
    setEditingProfessor(professor)
    setFormData({
      nome: professor.nome,
      email: professor.email,
      telefone: professor.telefone,
      disciplina: professor.disciplina
    })
    setIsDialogOpen(true)
  }

  const handleDelete = (id: string) => {
    if (confirm('Tem certeza que deseja excluir este professor?')) {
      setProfessores((currentProfessores) => currentProfessores.filter((professor) => professor.id !== id))
      toast.success('Professor excluído com sucesso!')
    }
  }

  const getTurmasVinculadas = (professorId: string) => {
    return turmas.filter((turma: any) => turma.professorId === professorId)
  }

  const filteredProfessores = professores.filter((professor) =>
    professor.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
    professor.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    professor.disciplina.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Professores</h1>
          <p className="text-muted-foreground">Gerencie o corpo docente da escola</p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}>
              <Plus className="mr-2 h-4 w-4" />
              Novo Professor
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingProfessor ? 'Editar Professor' : 'Novo Professor'}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="nome">Nome Completo</Label>
                <Input
                  id="nome"
                  value={formData.nome}
                  onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                  placeholder="Ex: Maria Silva Santos"
                  required
                />
              </div>
              
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="Ex: maria@csa.edu.br"
                  required
                />
              </div>
              
              <div>
                <Label htmlFor="telefone">Telefone</Label>
                <Input
                  id="telefone"
                  value={formData.telefone}
                  onChange={(e) => setFormData({ ...formData, telefone: e.target.value })}
                  placeholder="Ex: (11) 99999-9999"
                  required
                />
              </div>
              
              <div>
                <Label htmlFor="disciplina">Disciplina Principal</Label>
                <Input
                  id="disciplina"
                  value={formData.disciplina}
                  onChange={(e) => setFormData({ ...formData, disciplina: e.target.value })}
                  placeholder="Ex: Matemática"
                  required
                />
              </div>
              
              <div className="flex justify-end gap-2 pt-4">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit">
                  {editingProfessor ? 'Atualizar' : 'Criar'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex-1">
          <Input
            placeholder="Buscar professores..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredProfessores.map((professor) => {
          const turmasVinculadas = getTurmasVinculadas(professor.id)
          
          return (
            <Card key={professor.id}>
              <CardHeader className="pb-3">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-primary flex items-center justify-center">
                    <GraduationCap className="h-5 w-5 text-primary-foreground" />
                  </div>
                  <div className="flex-1">
                    <CardTitle className="text-lg">{professor.nome}</CardTitle>
                    <Badge variant="secondary" className="text-xs">
                      {professor.disciplina}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 mb-4">
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">{professor.email}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">{professor.telefone}</span>
                  </div>
                  
                  {turmasVinculadas.length > 0 && (
                    <div>
                      <p className="text-sm font-medium mb-2">Turmas:</p>
                      <div className="flex flex-wrap gap-1">
                        {turmasVinculadas.map((turma: any) => (
                          <Badge key={turma.id} variant="outline" className="text-xs">
                            {turma.nome}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleEdit(professor)}
                    className="flex-1"
                  >
                    <Pencil className="h-4 w-4 mr-1" />
                    Editar
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDelete(professor.id)}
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

      {filteredProfessores.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-8">
            <GraduationCap className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground text-center">
              {searchTerm ? 'Nenhum professor encontrado' : 'Nenhum professor cadastrado'}
            </p>
            {!searchTerm && (
              <p className="text-sm text-muted-foreground mt-2">
                Clique em "Novo Professor" para começar
              </p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}