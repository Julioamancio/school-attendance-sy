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
  serie: string
  turno: string
  professor?: string
  ano: number
  cor: string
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
  turma: string
  matricula: string
  email?: string
}

const cores = [
  '#3B82F6', '#EF4444', '#10B981', '#F59E0B', '#8B5CF6',
  '#EC4899', '#06B6D4', '#84CC16', '#F97316', '#6366F1'
]

export function TurmasPage({ user }: TurmasPageProps) {
  const [turmas, setTurmas] = useKV<Turma[]>('turmas', [])
  const [professores, setProfessores] = useKV<Professor[]>('professores', [])
  const [alunos] = useKV<Aluno[]>('alunos', [])
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingTurma, setEditingTurma] = useState<Turma | null>(null)
  const [searchTerm, setSearchTerm] = useState('')

  const [formData, setFormData] = useState({
    nome: '',
    serie: '',
    turno: 'Manhã' as 'Manhã' | 'Tarde' | 'Noite',
    professor: '',
    ano: new Date().getFullYear(),
    cor: cores[0]
  })

  if (user.role !== 'ADM') {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">Acesso negado. Apenas administradores podem gerenciar turmas.</p>
      </div>
    )
  }

  // Atualizar contagem de alunos em tempo real
  useEffect(() => {
    const atualizarContadores = () => {
      setTurmas(currentTurmas => 
        currentTurmas.map(turma => ({
          ...turma,
          totalAlunos: alunos.filter(aluno => aluno.turma === turma.id).length
        }))
      )
    }

    atualizarContadores()
  }, [alunos, setTurmas])

  // Filtrar turmas com base na busca
  const turmasFiltered = turmas.filter(turma =>
    turma.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
    turma.serie.toLowerCase().includes(searchTerm.toLowerCase()) ||
    turma.turno.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const resetForm = () => {
    setFormData({
      nome: '',
      serie: '',
      turno: 'Manhã',
      professor: '',
      ano: new Date().getFullYear(),
      cor: cores[0]
    })
    setEditingTurma(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.nome || !formData.serie) {
      toast.error('Preencha todos os campos obrigatórios')
      return
    }

    try {
      const professorInfo = professores.find(p => p.id === formData.professor)
      
      if (editingTurma) {
        // Editar turma existente
        const turmaAtualizada: Turma = {
          ...editingTurma,
          nome: formData.nome,
          serie: formData.serie,
          turno: formData.turno,
          professor: formData.professor || undefined,
          ano: formData.ano,
          cor: formData.cor,
          totalAlunos: alunos.filter(a => a.turma === editingTurma.id).length
        }

        setTurmas(current => 
          current.map(turma => 
            turma.id === editingTurma.id ? turmaAtualizada : turma
          )
        )

        // Atualizar vinculação do professor
        if (formData.professor && formData.professor !== editingTurma.professor) {
          setProfessores(current => 
            current.map(prof => {
              if (prof.id === formData.professor) {
                return {
                  ...prof,
                  turmasVinculadas: [...new Set([...prof.turmasVinculadas, editingTurma.id])]
                }
              }
              if (prof.id === editingTurma.professor) {
                return {
                  ...prof,
                  turmasVinculadas: prof.turmasVinculadas.filter(t => t !== editingTurma.id)
                }
              }
              return prof
            })
          )
        }

        toast.success('Turma atualizada com sucesso!')
      } else {
        // Criar nova turma
        const novaTurma: Turma = {
          id: Date.now().toString(),
          nome: formData.nome,
          serie: formData.serie,
          turno: formData.turno,
          professor: formData.professor || undefined,
          ano: formData.ano,
          cor: formData.cor,
          totalAlunos: 0
        }

        setTurmas(current => [...current, novaTurma])

        // Vincular professor se selecionado
        if (formData.professor) {
          setProfessores(current => 
            current.map(prof => 
              prof.id === formData.professor
                ? { ...prof, turmasVinculadas: [...prof.turmasVinculadas, novaTurma.id] }
                : prof
            )
          )
        }

        toast.success('Turma criada com sucesso!')
      }

      setIsDialogOpen(false)
      resetForm()
    } catch (error) {
      console.error('Erro ao salvar turma:', error)
      toast.error('Erro ao salvar turma')
    }
  }

  const handleEdit = (turma: Turma) => {
    setFormData({
      nome: turma.nome,
      serie: turma.serie,
      turno: turma.turno,
      professor: turma.professor || '',
      ano: turma.ano,
      cor: turma.cor
    })
    setEditingTurma(turma)
    setIsDialogOpen(true)
  }

  const handleDelete = async (id: string) => {
    const turma = turmas.find(t => t.id === id)
    if (!turma) return

    // Verificar se há alunos na turma
    const alunosNaTurma = alunos.filter(a => a.turma === id).length
    if (alunosNaTurma > 0) {
      toast.error(`Não é possível excluir a turma. Há ${alunosNaTurma} aluno(s) vinculado(s).`)
      return
    }

    if (confirm('Tem certeza que deseja excluir esta turma?')) {
      setTurmas(current => current.filter(t => t.id !== id))
      
      // Remover vinculação do professor
      if (turma.professor) {
        setProfessores(current => 
          current.map(prof => 
            prof.id === turma.professor
              ? { ...prof, turmasVinculadas: prof.turmasVinculadas.filter(t => t !== id) }
              : prof
          )
        )
      }
      
      toast.success('Turma excluída com sucesso!')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Turmas</h1>
          <p className="text-muted-foreground">Gerencie as turmas e organize os alunos</p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetForm} className="gap-2">
              <Plus size={16} />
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
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="nome">Nome da Turma *</Label>
                  <Input
                    id="nome"
                    value={formData.nome}
                    onChange={(e) => setFormData(prev => ({ ...prev, nome: e.target.value }))}
                    placeholder="Ex: Turma A"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="serie">Série/Ano *</Label>
                  <Input
                    id="serie"
                    value={formData.serie}
                    onChange={(e) => setFormData(prev => ({ ...prev, serie: e.target.value }))}
                    placeholder="Ex: 1º Ano, 5ª Série"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="turno">Turno *</Label>
                  <Select 
                    value={formData.turno} 
                    onValueChange={(value: 'Manhã' | 'Tarde' | 'Noite') => 
                      setFormData(prev => ({ ...prev, turno: value }))
                    }
                  >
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
                  <Label htmlFor="ano">Ano</Label>
                  <Input
                    id="ano"
                    type="number"
                    min="2020"
                    max="2030"
                    value={formData.ano}
                    onChange={(e) => setFormData(prev => ({ ...prev, ano: Number(e.target.value) }))}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="professor">Professor Responsável</Label>
                  <Select 
                    value={formData.professor} 
                    onValueChange={(value) => setFormData(prev => ({ ...prev, professor: value }))}
                  >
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

                <div className="space-y-2">
                  <Label htmlFor="cor">Cor da Turma</Label>
                  <div className="flex gap-2 flex-wrap">
                    {cores.map((cor) => (
                      <button
                        key={cor}
                        type="button"
                        className={`w-8 h-8 rounded-full border-2 ${
                          formData.cor === cor ? 'border-foreground' : 'border-muted'
                        }`}
                        style={{ backgroundColor: cor }}
                        onClick={() => setFormData(prev => ({ ...prev, cor }))}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex gap-2 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsDialogOpen(false)}
                >
                  Cancelar
                </Button>
                <Button type="submit">
                  {editingTurma ? 'Salvar Alterações' : 'Criar Turma'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Busca */}
      <Card>
        <CardContent className="p-4">
          <div className="space-y-2">
            <Label htmlFor="search">Pesquisar Turmas</Label>
            <Input
              id="search"
              placeholder="Digite o nome, série ou turno..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Lista de Turmas */}
      {turmasFiltered.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {turmasFiltered.map((turma) => {
            const professor = professores.find(p => p.id === turma.professor)
            
            return (
              <Card key={turma.id} className="hover:shadow-md transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-4 h-4 rounded-full"
                        style={{ backgroundColor: turma.cor }}
                      />
                      <CardTitle className="text-lg">{turma.nome}</CardTitle>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(turma)}
                        className="h-8 w-8 p-0"
                      >
                        <Pencil size={14} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(turma.id)}
                        className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                      >
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Série:</span>
                    <Badge variant="outline">{turma.serie}</Badge>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Turno:</span>
                    <Badge variant="secondary">{turma.turno}</Badge>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Ano:</span>
                    <span className="text-sm font-medium">{turma.ano}</span>
                  </div>
                  
                  {professor && (
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Professor:</span>
                      <div className="text-right">
                        <p className="text-sm font-medium">{professor.nome}</p>
                        <p className="text-xs text-muted-foreground">{professor.disciplina}</p>
                      </div>
                    </div>
                  )}
                  
                  <div className="flex items-center justify-between pt-2 border-t">
                    <div className="flex items-center gap-2">
                      <Users size={16} className="text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">Alunos:</span>
                    </div>
                    <Badge variant="default" className="gap-1">
                      <Users size={12} />
                      {turma.totalAlunos}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      ) : (
        <Card>
          <CardContent className="text-center py-12">
            <GraduationCap className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">
              {searchTerm ? 'Nenhuma turma encontrada' : 'Nenhuma turma cadastrada'}
            </h3>
            <p className="text-muted-foreground mb-4">
              {searchTerm 
                ? 'Tente ajustar os filtros de busca' 
                : 'Comece criando sua primeira turma'
              }
            </p>
            <Button onClick={() => { resetForm(); setIsDialogOpen(true); }} className="gap-2">
              <Plus size={16} />
              Nova Turma
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}