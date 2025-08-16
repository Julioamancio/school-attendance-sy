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
import { toast } from 'sonner'
import { Plus, Pencil, Trash2, Student, FileSpreadsheet, Users, X, CheckCircle, XCircle } from '@phosphor-icons/react'
import { User } from '../../App'
import { ImportExcelDialog } from './ImportExcelDialog'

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

export function AlunosPage({ user }: AlunosPageProps) {
  const [alunos, setAlunos] = useKV<Aluno[]>('alunos', [])
  const [turmas] = useKV('turmas', [])
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false)
  const [editingAluno, setEditingAluno] = useState<Aluno | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [turmaSelecionada, setTurmaSelecionada] = useState('all')
  const [alunosSelecionados, setAlunosSelecionados] = useState<string[]>([])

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.turmaId) {
      toast.error(
        'Por favor, selecione uma turma',
        {
          icon: <XCircle className="h-4 w-4" />
        }
      )
      return
    }
    
    const turmaSelecionada = turmas.find((t: any) => t.id === formData.turmaId)
    
    if (editingAluno) {
      setAlunos((currentAlunos) =>
        currentAlunos.map((aluno) =>
          aluno.id === editingAluno.id
            ? {
                ...aluno,
                ...formData,
                turmaNome: turmaSelecionada?.nome || ''
              }
            : aluno
        )
      )
      toast.success(
        'Aluno atualizado com sucesso!',
        {
          icon: <CheckCircle className="h-4 w-4" />
        }
      )
    } else {
      const novoAluno: Aluno = {
        id: Date.now().toString(),
        ...formData,
        turmaNome: turmaSelecionada?.nome || ''
      }
      
      setAlunos((currentAlunos) => [...currentAlunos, novoAluno])
      toast.success(
        'Aluno criado com sucesso!',
        {
          icon: <CheckCircle className="h-4 w-4" />
        }
      )
    }
    
    setIsDialogOpen(false)
    resetForm()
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

  const handleDelete = (id: string) => {
    if (confirm('Tem certeza que deseja excluir este aluno?')) {
      setAlunos((currentAlunos) => currentAlunos.filter((aluno) => aluno.id !== id))
      toast.success(
        'Aluno excluído com sucesso!',
        {
          icon: <Trash2 className="h-4 w-4" />
        }
      )
    }
  }

  const handleImportFromExcel = (nomes: string[], turmaId: string) => {
    const turmaSelecionada = turmas.find((t: any) => t.id === turmaId)
    
    const novosAlunos: Aluno[] = nomes.map(nome => ({
      id: Date.now().toString() + Math.random(),
      nome: nome.trim(),
      email: '',
      turmaId: turmaId,
      turmaNome: turmaSelecionada?.nome || '',
      dataNascimento: '',
      responsavel: '',
      telefoneResponsavel: ''
    }))
    
    setAlunos((currentAlunos) => [...currentAlunos, ...novosAlunos])
    toast.success(
      `${novosAlunos.length} aluno(s) importado(s) com sucesso para a turma ${turmaSelecionada?.nome}!`,
      {
        icon: <FileSpreadsheet className="h-4 w-4" />
      }
    )
  }

  const handleSelecionarTodos = (checked: boolean) => {
    if (checked) {
      const idsAlunosVisiveis = getAlunosFiltrados().map(aluno => aluno.id)
      setAlunosSelecionados(idsAlunosVisiveis)
    } else {
      setAlunosSelecionados([])
    }
  }

  const handleSelecionarAluno = (alunoId: string, checked: boolean) => {
    if (checked) {
      setAlunosSelecionados(prev => [...prev, alunoId])
    } else {
      setAlunosSelecionados(prev => prev.filter(id => id !== alunoId))
    }
  }

  const handleDeletarSelecionados = () => {
    if (alunosSelecionados.length === 0) {
      toast.error('Selecione pelo menos um aluno para excluir')
      return
    }

    if (confirm(`Tem certeza que deseja excluir ${alunosSelecionados.length} aluno(s) selecionado(s)?`)) {
      setAlunos((currentAlunos) => 
        currentAlunos.filter((aluno) => !alunosSelecionados.includes(aluno.id))
      )
      setAlunosSelecionados([])
      toast.success(`${alunosSelecionados.length} aluno(s) excluído(s) com sucesso!`)
    }
  }

  const getAlunosFiltrados = () => {
    let alunosFiltrados = alunos

    // Filtrar por turma selecionada
    if (turmaSelecionada && turmaSelecionada !== 'all') {
      alunosFiltrados = alunosFiltrados.filter((aluno) => aluno.turmaId === turmaSelecionada)
    }

    // Filtrar por termo de busca
    if (searchTerm) {
      alunosFiltrados = alunosFiltrados.filter((aluno) =>
        aluno.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
        aluno.email.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    return alunosFiltrados
  }

  const filteredAlunos = getAlunosFiltrados()
  const turmaAtual = turmas.find((t: any) => t.id === turmaSelecionada)
  const todosAlunosSelecionados = filteredAlunos.length > 0 && filteredAlunos.every(aluno => alunosSelecionados.includes(aluno.id))

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Alunos</h1>
          <p className="text-muted-foreground">Gerencie os alunos matriculados</p>
        </div>
        
        <div className="flex gap-2">
          <Button 
            variant="outline"
            onClick={() => setIsImportDialogOpen(true)}
          >
            <FileSpreadsheet className="mr-2 h-4 w-4" />
            Importar Excel
          </Button>
          
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={resetForm}>
                <Plus className="mr-2 h-4 w-4" />
                Novo Aluno
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {editingAluno ? 'Editar Aluno' : 'Novo Aluno'}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="nome">Nome Completo</Label>
                  <Input
                    id="nome"
                    value={formData.nome}
                    onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                    placeholder="Ex: João Silva Santos"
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
                    placeholder="Ex: joao@email.com"
                  />
                </div>
                
                <div>
                  <Label htmlFor="turma">Turma</Label>
                  <Select value={formData.turmaId} onValueChange={(value) => setFormData({ ...formData, turmaId: value })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione uma turma" />
                    </SelectTrigger>
                    <SelectContent>
                      {turmas.map((turma: any) => (
                        <SelectItem key={turma.id} value={turma.id || `turma-${turma.nome}`}>
                          {turma.nome}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="dataNascimento">Data de Nascimento</Label>
                  <Input
                    id="dataNascimento"
                    type="date"
                    value={formData.dataNascimento}
                    onChange={(e) => setFormData({ ...formData, dataNascimento: e.target.value })}
                  />
                </div>
                
                <div>
                  <Label htmlFor="responsavel">Responsável</Label>
                  <Input
                    id="responsavel"
                    value={formData.responsavel}
                    onChange={(e) => setFormData({ ...formData, responsavel: e.target.value })}
                    placeholder="Ex: Maria Silva Santos"
                  />
                </div>
                
                <div>
                  <Label htmlFor="telefoneResponsavel">Telefone do Responsável</Label>
                  <Input
                    id="telefoneResponsavel"
                    value={formData.telefoneResponsavel}
                    onChange={(e) => setFormData({ ...formData, telefoneResponsavel: e.target.value })}
                    placeholder="Ex: (11) 99999-9999"
                  />
                </div>
                
                <div className="flex justify-end gap-2 pt-4">
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Cancelar
                  </Button>
                  <Button type="submit">
                    {editingAluno ? 'Atualizar' : 'Criar'}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex-1">
          <Input
            placeholder="Buscar alunos..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        <div className="w-64">
          <Select value={turmaSelecionada} onValueChange={setTurmaSelecionada}>
            <SelectTrigger>
              <SelectValue placeholder="Selecione uma turma" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as turmas</SelectItem>
              {turmas.map((turma: any) => (
                <SelectItem key={turma.id} value={turma.id || `turma-${turma.nome}`}>
                  {turma.nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {turmaSelecionada && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setTurmaSelecionada('all')
              setAlunosSelecionados([])
            }}
          >
            <X className="h-4 w-4 mr-1" />
            Limpar filtro
          </Button>
        )}
      </div>

      {turmaSelecionada && turmaSelecionada !== 'all' && turmaAtual && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Turma: {turmaAtual.nome}
              </div>
              <Badge variant="outline">
                {filteredAlunos.length} aluno(s)
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-3 cursor-pointer">
                <Checkbox
                  checked={todosAlunosSelecionados}
                  onCheckedChange={handleSelecionarTodos}
                  className="h-4 w-4"
                />
                <span className="text-sm text-muted-foreground">
                  Selecionar todos ({filteredAlunos.length} alunos)
                </span>
              </label>
              
              {alunosSelecionados.length > 0 && (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">
                    {alunosSelecionados.length} selecionado(s)
                  </span>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={handleDeletarSelecionados}
                  >
                    <Trash2 className="h-4 w-4 mr-1" />
                    Excluir selecionados
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {turmaSelecionada && turmaSelecionada !== 'all' && filteredAlunos.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredAlunos.map((aluno) => (
            <Card key={aluno.id} className={`transition-all ${alunosSelecionados.includes(aluno.id) ? 'ring-2 ring-primary' : ''}`}>
              <CardHeader className="pb-3">
                <div className="flex items-center gap-3">
                  <Checkbox
                    checked={alunosSelecionados.includes(aluno.id)}
                    onCheckedChange={(checked) => handleSelecionarAluno(aluno.id, checked as boolean)}
                    className="h-4 w-4"
                  />
                  <div className="h-10 w-10 rounded-full bg-secondary flex items-center justify-center">
                    <Student className="h-5 w-5 text-secondary-foreground" />
                  </div>
                  <div className="flex-1">
                    <CardTitle className="text-lg">{aluno.nome}</CardTitle>
                    <Badge variant="outline" className="text-xs">
                      {aluno.turmaNome}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 mb-4">
                  {aluno.email && (
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-muted-foreground">Email:</span>
                      <span className="text-sm">{aluno.email}</span>
                    </div>
                  )}
                  {aluno.responsavel && (
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-muted-foreground">Responsável:</span>
                      <span className="text-sm">{aluno.responsavel}</span>
                    </div>
                  )}
                  {aluno.telefoneResponsavel && (
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-muted-foreground">Telefone:</span>
                      <span className="text-sm">{aluno.telefoneResponsavel}</span>
                    </div>
                  )}
                </div>
                
                <div className="flex gap-2 mt-4">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleEdit(aluno)}
                    className="flex-1"
                  >
                    <Pencil className="h-4 w-4 mr-1" />
                    Editar
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDelete(aluno.id)}
                    className="text-destructive hover:bg-destructive hover:text-destructive-foreground"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {(!turmaSelecionada || turmaSelecionada === 'all') && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-8">
            <Users className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground text-center">
              Selecione uma turma para visualizar os alunos
            </p>
            <p className="text-sm text-muted-foreground mt-2">
              Use o filtro acima para escolher uma turma específica
            </p>
          </CardContent>
        </Card>
      )}

      {turmaSelecionada && turmaSelecionada !== 'all' && filteredAlunos.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-8">
            <Student className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground text-center">
              {searchTerm ? 'Nenhum aluno encontrado nesta turma' : 'Nenhum aluno cadastrado nesta turma'}
            </p>
            {!searchTerm && (
              <p className="text-sm text-muted-foreground mt-2">
                Clique em "Novo Aluno" ou "Importar Excel" para adicionar alunos a esta turma
              </p>
            )}
          </CardContent>
        </Card>
      )}
      
      <ImportExcelDialog
        isOpen={isImportDialogOpen}
        onClose={() => setIsImportDialogOpen(false)}
        turmas={turmas}
        alunos={alunos}
        onImport={handleImportFromExcel}
      />
    </div>
  )
}