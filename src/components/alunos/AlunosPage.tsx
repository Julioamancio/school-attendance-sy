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
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import { Plus, Pencil, Trash2, Student, Upload, CheckSquare, X, Users } from '@phosphor-icons/react'
import { User } from '../../App'

interface AlunosPageProps {
  user: User
}

interface Aluno {
  id: string
  nome: string
  turmaId: string
}

interface Turma {
  id: string
  nome: string
  etapa: number
  turno: 'matutino' | 'vespertino' | 'noturno'
  totalAlunos: number
}

export function AlunosPage({ user }: AlunosPageProps) {
  const [alunos, setAlunos] = useKV<Aluno[]>('alunos', [])
  const [turmas] = useKV<Turma[]>('turmas', [])
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false)
  const [editingAluno, setEditingAluno] = useState<Aluno | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [turmaSelecionada, setTurmaSelecionada] = useState('')
  const [selectedAlunos, setSelectedAlunos] = useState<string[]>([])
  const [importData, setImportData] = useState('')
  const [turmaImport, setTurmaImport] = useState('')
  const [previewAlunos, setPreviewAlunos] = useState<string[]>([])

  const [formData, setFormData] = useState({
    nome: '',
    turmaId: ''
  })

  // Filtrar turmas baseado no papel do usuário
  const turmasDisponiveis = user.role === 'ADM' 
    ? turmas 
    : turmas.filter(t => user.turmasVinculadas?.includes(t.id))

  // Filtrar alunos baseado na turma selecionada e busca
  const alunosExibidos = alunos.filter(aluno => {
    const matchesTurma = !turmaSelecionada || aluno.turmaId === turmaSelecionada
    const matchesSearch = !searchTerm || aluno.nome.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesUserRole = user.role === 'ADM' || user.turmasVinculadas?.includes(aluno.turmaId)
    return matchesTurma && matchesSearch && matchesUserRole
  })

  const resetForm = () => {
    setFormData({
      nome: '',
      turmaId: ''
    })
    setEditingAluno(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.nome.trim() || !formData.turmaId) {
      toast.error('Nome e turma são obrigatórios')
      return
    }

    try {
      if (editingAluno) {
        // Atualizar aluno existente
        await setAlunos(prev => prev.map(aluno => 
          aluno.id === editingAluno.id 
            ? { ...aluno, ...formData }
            : aluno
        ))
        toast.success('Aluno atualizado com sucesso!')
      } else {
        // Criar novo aluno
        const novoAluno: Aluno = {
          id: Date.now().toString(),
          ...formData
        }
        
        await setAlunos(prev => [...prev, novoAluno])
        toast.success('Aluno criado com sucesso!')
      }
      
      setIsDialogOpen(false)
      resetForm()
    } catch (error) {
      toast.error('Erro ao salvar aluno')
    }
  }

  const handleEdit = (aluno: Aluno) => {
    setEditingAluno(aluno)
    setFormData({
      nome: aluno.nome,
      turmaId: aluno.turmaId
    })
    setIsDialogOpen(true)
  }

  const handleDelete = async (alunoId: string) => {
    try {
      await setAlunos(prev => prev.filter(aluno => aluno.id !== alunoId))
      toast.success('Aluno excluído com sucesso!')
      setSelectedAlunos(prev => prev.filter(id => id !== alunoId))
    } catch (error) {
      toast.error('Erro ao excluir aluno')
    }
  }

  const handleSelectAluno = (alunoId: string) => {
    setSelectedAlunos(prev => 
      prev.includes(alunoId)
        ? prev.filter(id => id !== alunoId)
        : [...prev, alunoId]
    )
  }

  const handleSelectAll = () => {
    if (selectedAlunos.length === alunosExibidos.length) {
      setSelectedAlunos([])
    } else {
      setSelectedAlunos(alunosExibidos.map(a => a.id))
    }
  }

  const handleDeleteSelected = async () => {
    if (selectedAlunos.length === 0) {
      toast.error('Selecione pelo menos um aluno')
      return
    }

    try {
      await setAlunos(prev => prev.filter(aluno => !selectedAlunos.includes(aluno.id)))
      toast.success(`${selectedAlunos.length} alunos excluídos com sucesso!`)
      setSelectedAlunos([])
    } catch (error) {
      toast.error('Erro ao excluir alunos')
    }
  }

  // Processar dados de importação
  const handleProcessImport = () => {
    if (!importData.trim() || !turmaImport) {
      toast.error('Selecione uma turma e cole os dados do Excel')
      return
    }

    // Dividir por linhas e filtrar linhas vazias
    const linhas = importData.split('\n').filter(linha => linha.trim())
    
    // Extrair apenas nomes (primeira coluna)
    const nomes = linhas.map(linha => {
      // Se for TSV (separado por tab), pegar primeira coluna
      const colunas = linha.split('\t')
      return colunas[0].trim()
    }).filter(nome => nome && nome.length > 0)

    if (nomes.length === 0) {
      toast.error('Nenhum nome válido encontrado')
      return
    }

    setPreviewAlunos(nomes)
  }

  const handleConfirmImport = async () => {
    if (previewAlunos.length === 0 || !turmaImport) {
      toast.error('Nenhum aluno para importar')
      return
    }

    try {
      const novosAlunos: Aluno[] = previewAlunos.map(nome => ({
        id: `${Date.now()}-${Math.random()}`,
        nome,
        turmaId: turmaImport
      }))

      await setAlunos(prev => [...prev, ...novosAlunos])
      
      toast.success(`${novosAlunos.length} alunos importados com sucesso!`)
      
      // Limpar dados de importação
      setImportData('')
      setTurmaImport('')
      setPreviewAlunos([])
      setIsImportDialogOpen(false)
      
    } catch (error) {
      toast.error('Erro ao importar alunos')
    }
  }

  const getTurmaInfo = (turmaId: string) => {
    const turma = turmas.find(t => t.id === turmaId)
    return turma ? `${turma.nome} - ${turma.etapa}ª Etapa` : 'Turma não encontrada'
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
          <h1 className="text-3xl font-bold">Alunos</h1>
          <p className="text-muted-foreground">
            Gerencie os alunos do sistema
          </p>
        </div>
        
        <div className="flex gap-2">
          {user.role === 'ADM' && (
            <Dialog open={isImportDialogOpen} onOpenChange={setIsImportDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline">
                  <Upload className="w-4 h-4 mr-2" />
                  Importar Excel
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Importar Alunos do Excel</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label>Turma de Destino *</Label>
                    <Select value={turmaImport} onValueChange={setTurmaImport}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione a turma" />
                      </SelectTrigger>
                      <SelectContent>
                        {turmasDisponiveis.map(turma => (
                          <SelectItem key={turma.id} value={turma.id}>
                            {turma.nome} - {turma.etapa}ª Etapa
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Dados do Excel (Coluna A - Nomes) *</Label>
                    <Textarea
                      value={importData}
                      onChange={(e) => setImportData(e.target.value)}
                      placeholder="Cole aqui os dados copiados da coluna A do Excel..."
                      className="min-h-[150px]"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Copie a coluna A inteira do Excel e cole aqui
                    </p>
                  </div>

                  <Button onClick={handleProcessImport} variant="outline" className="w-full">
                    Processar Dados
                  </Button>

                  {previewAlunos.length > 0 && (
                    <div className="border rounded-lg p-4">
                      <h4 className="font-medium mb-2">
                        Prévia da Importação ({previewAlunos.length} alunos)
                      </h4>
                      <div className="max-h-40 overflow-y-auto space-y-1">
                        {previewAlunos.map((nome, index) => (
                          <div key={index} className="text-sm p-2 bg-muted rounded">
                            {nome}
                          </div>
                        ))}
                      </div>
                      <div className="flex gap-2 mt-4">
                        <Button onClick={handleConfirmImport} className="flex-1">
                          Confirmar Importação
                        </Button>
                        <Button 
                          variant="outline" 
                          onClick={() => setPreviewAlunos([])}
                        >
                          Cancelar
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </DialogContent>
            </Dialog>
          )}

          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={resetForm}>
                <Plus className="w-4 h-4 mr-2" />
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
                  <Label htmlFor="nome">Nome Completo *</Label>
                  <Input
                    id="nome"
                    value={formData.nome}
                    onChange={(e) => setFormData(prev => ({ ...prev, nome: e.target.value }))}
                    placeholder="Digite o nome completo"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="turmaId">Turma *</Label>
                  <Select 
                    value={formData.turmaId} 
                    onValueChange={(value) => setFormData(prev => ({ ...prev, turmaId: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione a turma" />
                    </SelectTrigger>
                    <SelectContent>
                      {turmasDisponiveis.map(turma => (
                        <SelectItem key={turma.id} value={turma.id}>
                          {turma.nome} - {turma.etapa}ª Etapa
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex gap-2 pt-4">
                  <Button type="submit" className="flex-1">
                    {editingAluno ? 'Atualizar' : 'Criar'}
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
        <div className="w-64">
          <Select value={turmaSelecionada} onValueChange={setTurmaSelecionada}>
            <SelectTrigger>
              <SelectValue placeholder="Todas as turmas" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">Todas as turmas</SelectItem>
              {turmasDisponiveis.map(turma => (
                <SelectItem key={turma.id} value={turma.id}>
                  {turma.nome} - {turma.etapa}ª Etapa
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Mostrar alunos apenas se uma turma for selecionada */}
      {turmaSelecionada ? (
        <>
          {/* Controles de seleção */}
          {alunosExibidos.length > 0 && (
            <div className="flex items-center gap-4 p-4 bg-muted rounded-lg">
              <div className="flex items-center gap-2">
                <Checkbox
                  checked={selectedAlunos.length === alunosExibidos.length && alunosExibidos.length > 0}
                  onCheckedChange={handleSelectAll}
                />
                <span className="text-sm">
                  Selecionar todos ({selectedAlunos.length}/{alunosExibidos.length})
                </span>
              </div>
              
              {selectedAlunos.length > 0 && (
                <Button 
                  variant="destructive" 
                  size="sm"
                  onClick={handleDeleteSelected}
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Excluir Selecionados ({selectedAlunos.length})
                </Button>
              )}
            </div>
          )}

          {/* Lista de alunos */}
          {alunosExibidos.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {alunosExibidos.map((aluno) => {
                const turma = turmas.find(t => t.id === aluno.turmaId)
                return (
                  <Card key={aluno.id} className="hover:shadow-md transition-shadow">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Checkbox
                            checked={selectedAlunos.includes(aluno.id)}
                            onCheckedChange={() => handleSelectAluno(aluno.id)}
                          />
                          <CardTitle className="text-base flex items-center gap-2">
                            <Student className="w-4 h-4" />
                            {aluno.nome}
                          </CardTitle>
                        </div>
                        <div className="flex gap-1">
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => handleEdit(aluno)}
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => handleDelete(aluno.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">Turma:</span>
                        <Badge variant="outline">
                          {turma?.nome}
                        </Badge>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">Etapa:</span>
                        <Badge variant="secondary">
                          {turma?.etapa}ª Etapa
                        </Badge>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">Turno:</span>
                        <Badge variant={turma ? getTurnoBadgeVariant(turma.turno) : 'outline'}>
                          {turma?.turno}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          ) : (
            <Card>
              <CardContent className="text-center py-8">
                <Student className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">Nenhum aluno encontrado</h3>
                <p className="text-muted-foreground mb-4">
                  {searchTerm ? 'Nenhum aluno corresponde aos critérios de busca.' : 'Esta turma não possui alunos cadastrados.'}
                </p>
                {!searchTerm && (
                  <Button onClick={() => setIsDialogOpen(true)}>
                    <Plus className="w-4 h-4 mr-2" />
                    Adicionar primeiro aluno
                  </Button>
                )}
              </CardContent>
            </Card>
          )}
        </>
      ) : (
        <Card>
          <CardContent className="text-center py-12">
            <Users className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-xl font-medium mb-2">Selecione uma turma</h3>
            <p className="text-muted-foreground">
              Escolha uma turma no filtro acima para visualizar e gerenciar os alunos.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}