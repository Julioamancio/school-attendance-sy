import { useState } from 'react'
import { useKV } from '@github/spark/hooks'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { toast } from 'sonner'
import { Plus, Pencil, Trash2, Student, Upload, FileSpreadsheet, AlertCircle } from '@phosphor-icons/react'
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

export function AlunosPage({ user }: AlunosPageProps) {
  const [alunos, setAlunos] = useKV<Aluno[]>('alunos', [])
  const [turmas] = useKV('turmas', [])
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false)
  const [editingAluno, setEditingAluno] = useState<Aluno | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  
  // Import states
  const [importPreview, setImportPreview] = useState<string[]>([])
  const [selectedTurmaImport, setSelectedTurmaImport] = useState('selecionar')
  const [importWarnings, setImportWarnings] = useState<string[]>([])

  const [formData, setFormData] = useState({
    nome: '',
    email: '',
    turmaId: 'selecionar',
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
      turmaId: 'selecionar',
      dataNascimento: '',
      responsavel: '',
      telefoneResponsavel: ''
    })
    setEditingAluno(null)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    if (formData.turmaId === 'selecionar') {
      toast.error('Por favor, selecione uma turma')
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
      toast.success('Aluno atualizado com sucesso!')
    } else {
      const novoAluno: Aluno = {
        id: Date.now().toString(),
        ...formData,
        turmaNome: turmaSelecionada?.nome || ''
      }
      
      setAlunos((currentAlunos) => [...currentAlunos, novoAluno])
      toast.success('Aluno criado com sucesso!')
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
      toast.success('Aluno excluído com sucesso!')
    }
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (event) => {
      const content = event.target?.result as string
      const lines = content.split('\n').filter(line => line.trim())
      
      // Simular leitura da coluna A do Excel
      const nomes = lines.slice(1).map(line => line.split(',')[0] || line.split('\t')[0] || line).filter(nome => nome.trim())
      
      // Verificar duplicatas
      const warnings: string[] = []
      const duplicatas = nomes.filter(nome => 
        alunos.some(aluno => aluno.nome.toLowerCase() === nome.toLowerCase())
      )
      
      if (duplicatas.length > 0) {
        warnings.push(`${duplicatas.length} aluno(s) já cadastrado(s): ${duplicatas.slice(0, 3).join(', ')}${duplicatas.length > 3 ? '...' : ''}`)
      }
      
      setImportPreview(nomes)
      setImportWarnings(warnings)
    }
    
    reader.readAsText(file)
  }

  const handleImportConfirm = () => {
    if (!selectedTurmaImport || selectedTurmaImport === 'selecionar') {
      toast.error('Selecione uma turma para importar os alunos')
      return
    }
    
    const turmaSelecionada = turmas.find((t: any) => t.id === selectedTurmaImport)
    const novosAlunos: Aluno[] = importPreview
      .filter(nome => !alunos.some(aluno => aluno.nome.toLowerCase() === nome.toLowerCase()))
      .map(nome => ({
        id: Date.now().toString() + Math.random(),
        nome: nome.trim(),
        email: '',
        turmaId: selectedTurmaImport,
        turmaNome: turmaSelecionada?.nome || '',
        dataNascimento: '',
        responsavel: '',
        telefoneResponsavel: ''
      }))
    
    setAlunos((currentAlunos) => [...currentAlunos, ...novosAlunos])
    toast.success(`${novosAlunos.length} aluno(s) importado(s) com sucesso!`)
    
    setIsImportDialogOpen(false)
    setImportPreview([])
    setSelectedTurmaImport('selecionar')
    setImportWarnings([])
  }

  const filteredAlunos = alunos.filter((aluno) =>
    aluno.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
    aluno.turmaNome.toLowerCase().includes(searchTerm.toLowerCase()) ||
    aluno.email.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Alunos</h1>
          <p className="text-muted-foreground">Gerencie os alunos matriculados</p>
        </div>
        
        <div className="flex gap-2">
          <Dialog open={isImportDialogOpen} onOpenChange={setIsImportDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <FileSpreadsheet className="mr-2 h-4 w-4" />
                Importar Excel
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Importar Alunos do Excel</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="file">Arquivo Excel (apenas coluna A)</Label>
                  <Input
                    id="file"
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    onChange={handleFileUpload}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Apenas a coluna A será lida (nomes dos alunos)
                  </p>
                </div>
                
                {importPreview.length > 0 && (
                  <>
                    <div>
                      <Label htmlFor="turma">Turma de Destino</Label>
                      <Select value={selectedTurmaImport} onValueChange={setSelectedTurmaImport}>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione uma turma" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="selecionar" disabled>Selecione uma turma</SelectItem>
                          {turmas.map((turma: any) => (
                            <SelectItem key={turma.id} value={turma.id}>
                              {turma.nome}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    {importWarnings.length > 0 && (
                      <Alert>
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>
                          {importWarnings.map((warning, index) => (
                            <div key={index}>{warning}</div>
                          ))}
                        </AlertDescription>
                      </Alert>
                    )}
                    
                    <div className="max-h-32 overflow-y-auto border rounded p-2">
                      <p className="text-sm font-medium mb-2">Prévia ({importPreview.length} alunos):</p>
                      {importPreview.slice(0, 10).map((nome, index) => (
                        <div key={index} className="text-sm text-muted-foreground">
                          {nome}
                        </div>
                      ))}
                      {importPreview.length > 10 && (
                        <div className="text-xs text-muted-foreground">
                          ... e mais {importPreview.length - 10} alunos
                        </div>
                      )}
                    </div>
                    
                    <div className="flex justify-end gap-2">
                      <Button variant="outline" onClick={() => setIsImportDialogOpen(false)}>
                        Cancelar
                      </Button>
                      <Button onClick={handleImportConfirm}>
                        Confirmar Importação
                      </Button>
                    </div>
                  </>
                )}
              </div>
            </DialogContent>
          </Dialog>
          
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
                      <SelectItem value="selecionar" disabled>Selecione uma turma</SelectItem>
                      {turmas.map((turma: any) => (
                        <SelectItem key={turma.id} value={turma.id}>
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
                
                <div className="flex justify-end gap-2">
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
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredAlunos.map((aluno) => (
          <Card key={aluno.id}>
            <CardHeader className="pb-3">
              <div className="flex items-center gap-3">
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
              
              <div className="flex gap-2">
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

      {filteredAlunos.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-8">
            <Student className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground text-center">
              {searchTerm ? 'Nenhum aluno encontrado' : 'Nenhum aluno cadastrado'}
            </p>
            {!searchTerm && (
              <p className="text-sm text-muted-foreground mt-2">
                Clique em "Novo Aluno" ou "Importar Excel" para começar
              </p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}