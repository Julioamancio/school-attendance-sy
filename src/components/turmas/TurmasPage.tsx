import { useState, useEffect } from 'react'
import { useKV } from '@github/spark/hooks'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { Plus, Pencil, Trash2, Users, GraduationCap } from '@phosphor-icons/react'
import { User } from '../../App'

interface TurmasPageProps {
  user: User
}

interface Turma {
  id: string
  nome: string
  etapa: number
  turno: 'matutino' | 'vespertino' | 'noturno'
  totalAlunos: number
}

interface Professor {
  id: string
  nome: string
  email: string
  turmasVinculadas: string[]
}

interface Aluno {
  id: string
  nome: string
  turmaId: string
}

export function TurmasPage({ user }: TurmasPageProps) {
  const [turmas, setTurmas] = useKV<Turma[]>('turmas', [])
  const [professores] = useKV<Professor[]>('professores', [])
  const [alunos] = useKV<Aluno[]>('alunos', [])
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingTurma, setEditingTurma] = useState<Turma | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [dataLoaded, setDataLoaded] = useState(false)

  const [formData, setFormData] = useState({
    nome: '',
    etapa: 1,
    turno: 'matutino' as 'matutino' | 'vespertino' | 'noturno'
  })

  // Verificar se os dados foram carregados corretamente
  useEffect(() => {
    if (turmas !== undefined && alunos !== undefined && professores !== undefined) {
      setDataLoaded(true)
      console.log('Dados carregados:', { turmas: turmas.length, alunos: alunos.length, professores: professores.length })
    }
  }, [turmas, alunos, professores])

  if (user.role !== 'ADM') {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">Acesso negado. Apenas administradores podem gerenciar turmas.</p>
      </div>
    )
  }

  if (!dataLoaded) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <GraduationCap className="w-12 h-12 text-muted-foreground mx-auto mb-4 animate-pulse" />
          <p className="text-muted-foreground">Carregando dados...</p>
        </div>
      </div>
    )
  }

  // Atualizar contagem de alunos em tempo real
  useEffect(() => {
    // Só atualiza se turmas existirem para evitar limpar dados válidos
    if (turmas.length > 0) {
      setTurmas(currentTurmas => 
        currentTurmas.map(turma => ({
          ...turma,
          totalAlunos: alunos.filter(aluno => aluno.turmaId === turma.id).length
        }))
      )
    }
  }, [alunos]) // Remove setTurmas das dependências para evitar loops

  // Filtrar turmas com base na busca - garantir que turmas seja array válido
  const turmasFiltered = Array.isArray(turmas) ? turmas.filter(turma =>
    turma?.nome?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    turma?.etapa?.toString().includes(searchTerm) ||
    turma?.turno?.toLowerCase().includes(searchTerm.toLowerCase())
  ) : []

  const resetForm = () => {
    setFormData({
      nome: '',
      etapa: 1,
      turno: 'matutino'
    })
    setEditingTurma(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.nome.trim()) {
      toast.error('Nome da turma é obrigatório')
      return
    }

    try {
      if (editingTurma) {
        // Atualizar turma existente
        await setTurmas(prev => prev.map(turma => 
          turma.id === editingTurma.id 
            ? { ...turma, ...formData }
            : turma
        ))
        toast.success('Turma atualizada com sucesso!')
      } else {
        // Criar nova turma
        const novaTurma: Turma = {
          id: Date.now().toString(),
          ...formData,
          totalAlunos: 0
        }
        
        await setTurmas(prev => [...prev, novaTurma])
        toast.success('Turma criada com sucesso!')
      }
      
      setIsDialogOpen(false)
      resetForm()
    } catch (error) {
      toast.error('Erro ao salvar turma')
    }
  }

  const handleEdit = (turma: Turma) => {
    setEditingTurma(turma)
    setFormData({
      nome: turma.nome,
      etapa: turma.etapa,
      turno: turma.turno
    })
    setIsDialogOpen(true)
  }

  const handleDelete = async (turmaId: string) => {
    const alunosNaTurma = alunos.filter(aluno => aluno.turmaId === turmaId)
    
    if (alunosNaTurma.length > 0) {
      toast.error('Não é possível excluir turma com alunos vinculados')
      return
    }

    try {
      await setTurmas(prev => prev.filter(turma => turma.id !== turmaId))
      toast.success('Turma excluída com sucesso!')
    } catch (error) {
      toast.error('Erro ao excluir turma')
    }
  }

  const getTurnoLabel = (turno: string) => {
    switch (turno) {
      case 'matutino': return 'Matutino'
      case 'vespertino': return 'Vespertino'
      case 'noturno': return 'Noturno'
      default: return turno
    }
  }

  const getTurnoBadgeVariant = (turno: string) => {
    switch (turno) {
      case 'matutino': return 'default'
      case 'vespertino': return 'secondary'
      case 'noturno': return 'outline'
      default: return 'default'
    }
  }

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Turmas</h1>
          <p className="text-muted-foreground">
            Gerencie as turmas do sistema ({Array.isArray(turmas) ? turmas.length : 0} turmas encontradas)
          </p>
          {process.env.NODE_ENV === 'development' && (
            <p className="text-xs text-muted-foreground">
              Debug: turmas={typeof turmas}, length={Array.isArray(turmas) ? turmas.length : 'N/A'}
            </p>
          )}
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}>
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
              <div>
                <Label htmlFor="nome">Nome da Turma *</Label>
                <Input
                  id="nome"
                  value={formData.nome}
                  onChange={(e) => setFormData(prev => ({ ...prev, nome: e.target.value }))}
                  placeholder="Ex: 1º Ano A"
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
                <Label htmlFor="turno">Turno *</Label>
                <Select 
                  value={formData.turno} 
                  onValueChange={(value: 'matutino' | 'vespertino' | 'noturno') => 
                    setFormData(prev => ({ ...prev, turno: value }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o turno" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="matutino">Matutino</SelectItem>
                    <SelectItem value="vespertino">Vespertino</SelectItem>
                    <SelectItem value="noturno">Noturno</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex gap-2 pt-4">
                <Button type="submit" className="flex-1">
                  {editingTurma ? 'Atualizar' : 'Criar'}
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

      {/* Barra de busca */}
      <div className="flex gap-4">
        <div className="flex-1">
          <Input
            placeholder="Buscar turmas..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Lista de turmas */}
      {turmasFiltered.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {turmasFiltered.map((turma) => (
            <Card key={turma.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <GraduationCap className="w-5 h-5" />
                    {turma.nome}
                  </CardTitle>
                  <div className="flex gap-1">
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => handleEdit(turma)}
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => handleDelete(turma.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Etapa:</span>
                  <Badge variant="outline">{turma.etapa}ª Etapa</Badge>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Turno:</span>
                  <Badge variant={getTurnoBadgeVariant(turma.turno)}>
                    {getTurnoLabel(turma.turno)}
                  </Badge>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Alunos:</span>
                  <div className="flex items-center gap-1">
                    <Users className="w-4 h-4" />
                    <span className="font-medium">{turma.totalAlunos}</span>
                  </div>
                </div>

                <div className="pt-2 border-t">
                  <p className="text-xs text-muted-foreground">
                    Professores vinculados: {professores.filter(p => p.turmasVinculadas.includes(turma.id)).length}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="text-center py-8">
            <GraduationCap className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">Nenhuma turma encontrada</h3>
            <p className="text-muted-foreground mb-4">
              {searchTerm ? 'Nenhuma turma corresponde aos critérios de busca.' : 'Comece criando sua primeira turma.'}
            </p>
            {!searchTerm && (
              <Button onClick={() => setIsDialogOpen(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Criar primeira turma
              </Button>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}