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
import { Separator } from '@/components/ui/separator'
import { toast } from 'sonner'
import { Plus, Pencil, Trash2, Student, Upload, CheckSquare, X, Users } from '@phosphor-icons/react'
import { User } from '../../App'

interface AlunosPageProps {
  user: User
}

interface Aluno {
  id: string
  nome: string
  turma: string
  matricula: string
  email?: string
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

export function AlunosPage({ user }: AlunosPageProps) {
  const [alunos, setAlunos] = useKV<Aluno[]>('alunos', [])
  const [turmas, setTurmas] = useKV<Turma[]>('turmas', [])
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false)
  const [editingAluno, setEditingAluno] = useState<Aluno | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [turmaSelecionada, setTurmaSelecionada] = useState('')
  const [selectedAlunos, setSelectedAlunos] = useState<string[]>([])
  const [todosSelecionados, setTodosSelecionados] = useState(false)
  const [importData, setImportData] = useState('')
  const [turmaImport, setTurmaImport] = useState('')
  const [previewAlunos, setPreviewAlunos] = useState<string[]>([])

  const [formData, setFormData] = useState({
    nome: '',
    email: '',
    turma: '',
    matricula: ''
  })

  if (user.role !== 'ADM') {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">Acesso negado. Apenas administradores podem gerenciar alunos.</p>
      </div>
    )
  }

  // Filtrar alunos por turma selecionada
  const alunosFiltered = alunos.filter(aluno => {
    const matchesSearch = aluno.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         aluno.matricula.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesTurma = turmaSelecionada === '' || aluno.turma === turmaSelecionada
    return matchesSearch && matchesTurma
  })

  // Atualizar total de alunos das turmas
  const atualizarTotalAlunos = (turmaId: string) => {
    const totalAlunos = alunos.filter(a => a.turma === turmaId).length
    setTurmas(current => 
      current.map(turma => 
        turma.id === turmaId 
          ? { ...turma, totalAlunos }
          : turma
      )
    )
  }

  const resetForm = () => {
    setFormData({
      nome: '',
      email: '',
      turma: turmaSelecionada || '',
      matricula: ''
    })
    setEditingAluno(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.nome || !formData.turma || !formData.matricula) {
      toast.error('Preencha todos os campos obrigatórios')
      return
    }

    // Verificar se matrícula já existe
    const matriculaExiste = alunos.some(a => 
      a.matricula === formData.matricula && a.id !== editingAluno?.id
    )
    
    if (matriculaExiste) {
      toast.error('Matrícula já existe')
      return
    }

    try {
      if (editingAluno) {
        // Editar aluno existente
        setAlunos(current => 
          current.map(aluno => 
            aluno.id === editingAluno.id 
              ? {
                  ...aluno,
                  nome: formData.nome,
                  email: formData.email,
                  turma: formData.turma,
                  matricula: formData.matricula
                }
              : aluno
          )
        )
        toast.success('Aluno atualizado com sucesso!')
        
        // Atualizar contadores se mudou de turma
        if (editingAluno.turma !== formData.turma) {
          atualizarTotalAlunos(editingAluno.turma)
          atualizarTotalAlunos(formData.turma)
        }
      } else {
        // Criar novo aluno
        const novoAluno: Aluno = {
          id: Date.now().toString(),
          nome: formData.nome,
          email: formData.email,
          turma: formData.turma,
          matricula: formData.matricula
        }

        setAlunos(current => [...current, novoAluno])
        atualizarTotalAlunos(formData.turma)
        toast.success('Aluno criado com sucesso!')
      }

      setIsDialogOpen(false)
      resetForm()
    } catch (error) {
      console.error('Erro ao salvar aluno:', error)
      toast.error('Erro ao salvar aluno')
    }
  }

  const handleEdit = (aluno: Aluno) => {
    setFormData({
      nome: aluno.nome,
      email: aluno.email || '',
      turma: aluno.turma,
      matricula: aluno.matricula
    })
    setEditingAluno(aluno)
    setIsDialogOpen(true)
  }

  const handleDelete = async (id: string) => {
    const aluno = alunos.find(a => a.id === id)
    if (!aluno) return

    if (confirm('Tem certeza que deseja excluir este aluno?')) {
      setAlunos(current => current.filter(a => a.id !== id))
      atualizarTotalAlunos(aluno.turma)
      toast.success('Aluno excluído com sucesso!')
    }
  }

  const handleSelecionarTodos = () => {
    const novoEstado = !todosSelecionados
    setTodosSelecionados(novoEstado)
    
    if (novoEstado) {
      setSelectedAlunos(alunosFiltered.map(a => a.id))
    } else {
      setSelectedAlunos([])
    }
  }

  const handleSelecionarAluno = (alunoId: string, selected: boolean) => {
    if (selected) {
      setSelectedAlunos(prev => [...prev, alunoId])
    } else {
      setSelectedAlunos(prev => prev.filter(id => id !== alunoId))
      setTodosSelecionados(false)
    }
  }

  const handleDeletarSelecionados = async () => {
    if (selectedAlunos.length === 0) {
      toast.error('Nenhum aluno selecionado')
      return
    }

    if (confirm(`Tem certeza que deseja excluir ${selectedAlunos.length} aluno(s)?`)) {
      const alunosParaDeletar = alunos.filter(a => selectedAlunos.includes(a.id))
      setAlunos(current => current.filter(a => !selectedAlunos.includes(a.id)))
      
      // Atualizar contadores das turmas afetadas
      const turmasAfetadas = [...new Set(alunosParaDeletar.map(a => a.turma))]
      turmasAfetadas.forEach(turmaId => atualizarTotalAlunos(turmaId))
      
      setSelectedAlunos([])
      setTodosSelecionados(false)
      toast.success(`${selectedAlunos.length} aluno(s) excluído(s) com sucesso!`)
    }
  }

  // Funções de importação
  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (e) => {
      const text = e.target?.result as string
      setImportData(text)
      processImportData(text)
    }
    reader.readAsText(file)
  }

  const processImportData = (data: string) => {
    try {
      // Simular processamento de Excel - assumindo que seja CSV ou texto simples
      const lines = data.split('\n').filter(line => line.trim())
      const nomesAlunos = lines.map(line => {
        // Pegar apenas a primeira coluna (coluna A)
        const colunas = line.split(',')
        return colunas[0]?.trim() || ''
      }).filter(nome => nome && nome !== 'Nome') // Remover cabeçalho se existir

      setPreviewAlunos(nomesAlunos)
    } catch (error) {
      toast.error('Erro ao processar arquivo. Verifique o formato.')
    }
  }

  const confirmarImport = () => {
    if (!turmaImport) {
      toast.error('Selecione uma turma para importação')
      return
    }

    if (previewAlunos.length === 0) {
      toast.error('Nenhum aluno para importar')
      return
    }

    let alunosImportados = 0
    let alunosDuplicados = 0

    previewAlunos.forEach((nome, index) => {
      if (!nome.trim()) return

      const matricula = `IMP${Date.now()}${index}`
      
      // Verificar se já existe aluno com esse nome na mesma turma
      const alunoExiste = alunos.some(a => 
        a.nome.toLowerCase() === nome.toLowerCase() && a.turma === turmaImport
      )

      if (alunoExiste) {
        alunosDuplicados++
        return
      }

      const novoAluno: Aluno = {
        id: Date.now().toString() + index,
        nome: nome.trim(),
        turma: turmaImport,
        matricula,
        email: ''
      }

      setAlunos(current => [...current, novoAluno])
      alunosImportados++
    })

    atualizarTotalAlunos(turmaImport)
    
    toast.success(`${alunosImportados} aluno(s) importado(s) com sucesso!${alunosDuplicados > 0 ? ` ${alunosDuplicados} duplicado(s) ignorado(s).` : ''}`)
    
    // Limpar importação
    setImportData('')
    setPreviewAlunos([])
    setTurmaImport('')
    setIsImportDialogOpen(false)
  }

  const turmaInfo = turmas.find(t => t.id === turmaSelecionada)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Alunos</h1>
          <p className="text-muted-foreground">Gerencie os alunos cadastrados no sistema</p>
        </div>
        
        <div className="flex items-center gap-2">
          {selectedAlunos.length > 0 && (
            <Button
              variant="destructive"
              onClick={handleDeletarSelecionados}
              className="gap-2"
            >
              <Trash2 size={16} />
              Deletar Selecionados ({selectedAlunos.length})
            </Button>
          )}

          <Dialog open={isImportDialogOpen} onOpenChange={setIsImportDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="gap-2">
                <Upload size={16} />
                Importar Excel
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Importar Alunos do Excel</DialogTitle>
              </DialogHeader>

              <div className="space-y-4">
                <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg">
                  <h4 className="font-medium text-blue-900 mb-2">Instruções:</h4>
                  <ul className="text-sm text-blue-800 space-y-1">
                    <li>• O arquivo deve conter os nomes dos alunos na coluna A</li>
                    <li>• Formatos aceitos: CSV ou TXT</li>
                    <li>• Um nome por linha</li>
                    <li>• Alunos duplicados serão ignorados</li>
                  </ul>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="turma-import">Turma de Destino *</Label>
                  <Select value={turmaImport} onValueChange={setTurmaImport}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione a turma" />
                    </SelectTrigger>
                    <SelectContent>
                      {turmas.map((turma) => (
                        <SelectItem key={turma.id} value={turma.id}>
                          {turma.nome} - {turma.serie} ({turma.turno})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="file-upload">Arquivo</Label>
                  <Input
                    id="file-upload"
                    type="file"
                    accept=".csv,.txt"
                    onChange={handleFileUpload}
                  />
                </div>

                {previewAlunos.length > 0 && (
                  <div className="space-y-2">
                    <Label>Prévia dos Alunos ({previewAlunos.length})</Label>
                    <div className="max-h-48 overflow-y-auto border rounded-lg p-3 bg-muted/20">
                      {previewAlunos.map((nome, index) => (
                        <div key={index} className="text-sm py-1">
                          {index + 1}. {nome}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex gap-2 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsImportDialogOpen(false)}
                  >
                    Cancelar
                  </Button>
                  <Button
                    onClick={confirmarImport}
                    disabled={!turmaImport || previewAlunos.length === 0}
                  >
                    Importar {previewAlunos.length} Aluno(s)
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
          
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={resetForm} className="gap-2">
                <Plus size={16} />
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
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="nome">Nome Completo *</Label>
                    <Input
                      id="nome"
                      value={formData.nome}
                      onChange={(e) => setFormData(prev => ({ ...prev, nome: e.target.value }))}
                      placeholder="Ex: João Silva Santos"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="matricula">Matrícula *</Label>
                    <Input
                      id="matricula"
                      value={formData.matricula}
                      onChange={(e) => setFormData(prev => ({ ...prev, matricula: e.target.value }))}
                      placeholder="Ex: 2024001"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email">E-mail</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                      placeholder="aluno@escola.com"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="turma">Turma *</Label>
                    <Select 
                      value={formData.turma} 
                      onValueChange={(value) => setFormData(prev => ({ ...prev, turma: value }))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione uma turma" />
                      </SelectTrigger>
                      <SelectContent>
                        {turmas.map((turma) => (
                          <SelectItem key={turma.id} value={turma.id}>
                            {turma.nome} - {turma.serie} ({turma.turno})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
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
                    {editingAluno ? 'Salvar Alterações' : 'Criar Aluno'}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Filtros */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="search">Pesquisar Alunos</Label>
              <Input
                id="search"
                placeholder="Digite o nome ou matrícula..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="turma-filter">Filtrar por Turma *</Label>
              <Select value={turmaSelecionada} onValueChange={setTurmaSelecionada}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione uma turma" />
                </SelectTrigger>
                <SelectContent>
                  {turmas.map((turma) => (
                    <SelectItem key={turma.id} value={turma.id}>
                      {turma.nome} - {turma.serie} ({turma.turno}) - {turma.totalAlunos} alunos
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {turmaSelecionada && turmaInfo && (
            <div className="mt-4 p-3 bg-muted/50 rounded-lg">
              <p className="text-sm">
                <strong>Turma selecionada:</strong> {turmaInfo.nome} - {turmaInfo.serie} ({turmaInfo.turno}) 
                • <strong>{turmaInfo.totalAlunos}</strong> alunos cadastrados
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Lista de Alunos */}
      {!turmaSelecionada ? (
        <Card>
          <CardContent className="text-center py-12">
            <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">Selecione uma turma</h3>
            <p className="text-muted-foreground">
              Escolha uma turma para visualizar e gerenciar seus alunos
            </p>
          </CardContent>
        </Card>
      ) : alunosFiltered.length > 0 ? (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Student className="w-5 h-5" />
                Alunos - {turmaInfo?.nome} ({alunosFiltered.length})
              </CardTitle>
              
              {alunosFiltered.length > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSelecionarTodos}
                  className="gap-2"
                >
                  {todosSelecionados ? <X size={16} /> : <CheckSquare size={16} />}
                  {todosSelecionados ? 'Desmarcar Todos' : 'Selecionar Todos'}
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {alunosFiltered.map((aluno) => {
                const turma = turmas.find(t => t.id === aluno.turma)
                const isSelected = selectedAlunos.includes(aluno.id)
                
                return (
                  <Card
                    key={aluno.id}
                    className={`transition-colors ${
                      isSelected ? 'bg-muted/50 border-primary' : 'hover:bg-muted/25'
                    }`}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-3">
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={(checked) => 
                            handleSelecionarAluno(aluno.id, checked as boolean)
                          }
                        />
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEdit(aluno)}
                            className="h-8 w-8 p-0"
                          >
                            <Pencil size={14} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(aluno.id)}
                            className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                          >
                            <Trash2 size={14} />
                          </Button>
                        </div>
                      </div>
                      
                      <div className="space-y-2">
                        <h3 className="font-medium text-sm">{aluno.nome}</h3>
                        <div className="text-xs text-muted-foreground space-y-1">
                          <p><strong>Matrícula:</strong> {aluno.matricula}</p>
                          <p><strong>Turma:</strong> {turma?.nome || 'N/A'}</p>
                          {aluno.email && (
                            <p><strong>E-mail:</strong> {aluno.email}</p>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="text-center py-12">
            <Student className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">Nenhum aluno encontrado</h3>
            <p className="text-muted-foreground mb-4">
              Esta turma não possui alunos cadastrados ou nenhum corresponde ao filtro aplicado
            </p>
            <Button onClick={() => { resetForm(); setIsDialogOpen(true); }} className="gap-2">
              <Plus size={16} />
              Cadastrar Primeiro Aluno
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}