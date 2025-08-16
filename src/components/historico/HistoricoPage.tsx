import { useState } from 'react'
import { useKV } from '@github/spark/hooks'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog'
import { toast } from 'sonner'
import { 
  Clock, 
  Trash, 
  CheckSquare, 
  XCircle, 
  Users, 
  Calendar,
  AlertTriangle,
  TrashSimple,
  Filter
} from '@phosphor-icons/react'
import { User } from '../../App'
import { RegistroPresenca } from '../../lib/participacao-automatica'

interface HistoricoPageProps {
  user: User
}

export function HistoricoPage({ user }: HistoricoPageProps) {
  const [atividades] = useKV('atividades', [])
  const [alunos] = useKV('alunos', [])
  const [turmas] = useKV('turmas', [])
  const [registros, setRegistros] = useKV<RegistroPresenca[]>('chamadas', [])
  
  const [turmaSelecionada, setTurmaSelecionada] = useState('all')
  const [atividadeSelecionada, setAtividadeSelecionada] = useState('all')
  const [registrosSelecionados, setRegistrosSelecionados] = useState<string[]>([])
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [isDeleteAllDialogOpen, setIsDeleteAllDialogOpen] = useState(false)

  // Filtrar turmas baseado na permissão do usuário
  const getTurmasDisponiveis = () => {
    if (user.role === 'ADM') {
      return turmas
    }
    // Para professores, mostrar apenas turmas vinculadas
    return turmas.filter((turma: any) => 
      user.turmasVinculadas?.includes(turma.id)
    )
  }

  // Filtrar atividades da turma selecionada
  const getAtividadesDaTurma = () => {
    if (!turmaSelecionada || turmaSelecionada === 'all') return []
    
    return atividades.filter((atividade: any) => {
      const pertenceATurma = atividade.turmaId === turmaSelecionada
      if (user.role === 'ADM') {
        return pertenceATurma
      }
      return pertenceATurma && atividade.professorId === user.id
    })
  }

  // Obter registros filtrados
  const getRegistrosFiltrados = () => {
    let registrosFiltrados = registros

    // Filtrar por turma
    if (turmaSelecionada && turmaSelecionada !== 'all') {
      const atividadesDaTurma = atividades.filter((a: any) => a.turmaId === turmaSelecionada)
      const atividadeIds = atividadesDaTurma.map((a: any) => a.id)
      registrosFiltrados = registrosFiltrados.filter((registro) => 
        atividadeIds.includes(registro.atividadeId)
      )
    }

    // Filtrar por atividade específica
    if (atividadeSelecionada && atividadeSelecionada !== 'all') {
      registrosFiltrados = registrosFiltrados.filter((registro) => 
        registro.atividadeId === atividadeSelecionada
      )
    }

    // Filtrar por permissões do usuário
    if (user.role === 'PROFESSOR') {
      registrosFiltrados = registrosFiltrados.filter((registro) => 
        registro.professorId === user.id
      )
    }

    // Ordenar por data (mais recente primeiro)
    return registrosFiltrados.sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime())
  }

  // Agrupar registros por data
  const getRegistrosAgrupados = () => {
    const registrosFiltrados = getRegistrosFiltrados()
    const grupos: Record<string, RegistroPresenca[]> = {}

    registrosFiltrados.forEach((registro) => {
      const chave = `${registro.data}-${registro.atividadeId}`
      if (!grupos[chave]) {
        grupos[chave] = []
      }
      grupos[chave].push(registro)
    })

    return Object.entries(grupos).map(([chave, registros]) => {
      const [data, atividadeId] = chave.split('-')
      const atividade = atividades.find((a: any) => a.id === atividadeId)
      const turma = turmas.find((t: any) => t.id === atividade?.turmaId)
      
      return {
        chave,
        data,
        atividade,
        turma,
        registros,
        totalPresentes: registros.filter(r => r.presente).length,
        totalAlunos: registros.length
      }
    }).sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime())
  }

  const handleSelecionarRegistro = (registroId: string, checked: boolean) => {
    if (checked) {
      setRegistrosSelecionados(prev => [...prev, registroId])
    } else {
      setRegistrosSelecionados(prev => prev.filter(id => id !== registroId))
    }
  }

  const handleSelecionarTodosRegistros = (checked: boolean) => {
    if (checked) {
      const todosIds = getRegistrosFiltrados().map(r => r.id)
      setRegistrosSelecionados(todosIds)
    } else {
      setRegistrosSelecionados([])
    }
  }

  const handleDeletarRegistrosSelecionados = () => {
    if (registrosSelecionados.length === 0) {
      toast.error('Selecione pelo menos um registro para deletar')
      return
    }

    setRegistros((currentRegistros) => 
      currentRegistros.filter(registro => !registrosSelecionados.includes(registro.id))
    )

    toast.success(`${registrosSelecionados.length} registro(s) deletado(s) com sucesso`)
    setRegistrosSelecionados([])
    setIsDeleteDialogOpen(false)
  }

  const handleDeletarTodasChamadasTurma = () => {
    if (!turmaSelecionada || turmaSelecionada === 'all') {
      toast.error('Selecione uma turma')
      return
    }

    const atividadesDaTurma = atividades.filter((a: any) => a.turmaId === turmaSelecionada)
    const atividadeIds = atividadesDaTurma.map((a: any) => a.id)
    
    const registrosParaDeletar = registros.filter((registro) => 
      atividadeIds.includes(registro.atividadeId)
    )

    if (registrosParaDeletar.length === 0) {
      toast.error('Nenhuma chamada encontrada para esta turma')
      return
    }

    setRegistros((currentRegistros) => 
      currentRegistros.filter(registro => !atividadeIds.includes(registro.atividadeId))
    )

    const turmaNome = turmas.find((t: any) => t.id === turmaSelecionada)?.nome || 'turma'
    toast.success(`Todas as ${registrosParaDeletar.length} chamada(s) da turma ${turmaNome} foram deletadas`)
    setIsDeleteAllDialogOpen(false)
  }

  const registrosAgrupados = getRegistrosAgrupados()
  const registrosFiltrados = getRegistrosFiltrados()
  const todosRegistrosSelecionados = registrosFiltrados.length > 0 && 
    registrosFiltrados.every(r => registrosSelecionados.includes(r.id))

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Histórico de Chamadas</h1>
          <p className="text-muted-foreground">Visualize e gerencie o histórico de chamadas realizadas</p>
        </div>
        
        <div className="flex gap-2">
          {registrosSelecionados.length > 0 && (
            <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="destructive" size="sm">
                  <Trash className="mr-2 h-4 w-4" />
                  Deletar Selecionados ({registrosSelecionados.length})
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-destructive" />
                    Confirmar Exclusão
                  </DialogTitle>
                </DialogHeader>
                <p className="text-sm text-muted-foreground">
                  Tem certeza que deseja deletar {registrosSelecionados.length} registro(s) de chamada selecionado(s)? 
                  Esta ação não pode ser desfeita.
                </p>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
                    Cancelar
                  </Button>
                  <Button variant="destructive" onClick={handleDeletarRegistrosSelecionados}>
                    Deletar
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}

          {turmaSelecionada && turmaSelecionada !== 'all' && (
            <Dialog open={isDeleteAllDialogOpen} onOpenChange={setIsDeleteAllDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="destructive" size="sm">
                  <TrashSimple className="mr-2 h-4 w-4" />
                  Deletar Todas da Turma
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-destructive" />
                    Deletar Todas as Chamadas da Turma
                  </DialogTitle>
                </DialogHeader>
                <p className="text-sm text-muted-foreground">
                  Tem certeza que deseja deletar TODAS as chamadas da turma selecionada? 
                  Esta ação não pode ser desfeita e afetará todos os registros de presença desta turma.
                </p>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsDeleteAllDialogOpen(false)}>
                    Cancelar
                  </Button>
                  <Button variant="destructive" onClick={handleDeletarTodasChamadasTurma}>
                    Deletar Todas
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </div>

      {/* Filtros */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filtros
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Turma:</label>
              <Select value={turmaSelecionada} onValueChange={setTurmaSelecionada}>
                <SelectTrigger>
                  <SelectValue placeholder="Todas as turmas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas as turmas</SelectItem>
                  {getTurmasDisponiveis().map((turma: any) => (
                    <SelectItem key={turma.id} value={turma.id}>
                      {turma.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <label className="text-sm font-medium mb-2 block">Atividade:</label>
              <Select 
                value={atividadeSelecionada} 
                onValueChange={setAtividadeSelecionada}
                disabled={!turmaSelecionada || turmaSelecionada === 'all'}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Todas as atividades" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas as atividades</SelectItem>
                  {getAtividadesDaTurma().map((atividade: any) => (
                    <SelectItem key={atividade.id} value={atividade.id}>
                      {atividade.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Controles de seleção */}
      {registrosFiltrados.length > 0 && (
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Checkbox
                  checked={todosRegistrosSelecionados}
                  onCheckedChange={handleSelecionarTodosRegistros}
                  className="h-5 w-5"
                />
                <span className="text-sm font-medium">
                  Selecionar todos os registros ({registrosFiltrados.length})
                </span>
              </div>
              
              {registrosSelecionados.length > 0 && (
                <Badge variant="secondary">
                  {registrosSelecionados.length} selecionado(s)
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Lista de registros agrupados */}
      {registrosAgrupados.length > 0 ? (
        <div className="space-y-4">
          {registrosAgrupados.map((grupo) => (
            <Card key={grupo.chave}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="h-5 w-5" />
                    {new Date(grupo.data).toLocaleDateString('pt-BR')} - {grupo.atividade?.nome}
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">
                      {grupo.turma?.nome}
                    </Badge>
                    <Badge variant="secondary">
                      {grupo.atividade?.tipo}
                    </Badge>
                    <Badge variant={grupo.totalPresentes === grupo.totalAlunos ? 'default' : 'secondary'}>
                      {grupo.totalPresentes}/{grupo.totalAlunos} presentes
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {grupo.registros.map((registro) => {
                    const aluno = alunos.find((a: any) => a.id === registro.alunoId)
                    const isSelected = registrosSelecionados.includes(registro.id)
                    
                    return (
                      <div
                        key={registro.id}
                        className={`flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-muted/50 transition-colors ${
                          isSelected ? 'ring-2 ring-primary' : ''
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={(checked) => 
                              handleSelecionarRegistro(registro.id, checked as boolean)
                            }
                            className="h-4 w-4"
                          />
                          <div>
                            <p className="font-medium">{aluno?.nome || 'Aluno não encontrado'}</p>
                            <p className="text-sm text-muted-foreground">
                              Registro ID: {registro.id.slice(-8)}
                            </p>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          {registro.presente ? (
                            <Badge variant="default" className="flex items-center gap-1">
                              <CheckSquare className="h-3 w-3" />
                              Presente
                            </Badge>
                          ) : (
                            <Badge variant="secondary" className="flex items-center gap-1">
                              <XCircle className="h-3 w-3" />
                              Ausente
                            </Badge>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-8">
            <Clock className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground text-center">
              {turmaSelecionada || atividadeSelecionada
                ? 'Nenhuma chamada encontrada com os filtros aplicados'
                : 'Nenhuma chamada foi realizada ainda'
              }
            </p>
            <p className="text-sm text-muted-foreground mt-2">
              {turmaSelecionada || atividadeSelecionada
                ? 'Tente ajustar os filtros ou verificar se há chamadas registradas'
                : 'Comece realizando chamadas na aba "Chamada"'
              }
            </p>
          </CardContent>
        </Card>
      )}

      {/* Resumo */}
      {registrosFiltrados.length > 0 && (
        <Card>
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-blue-600" />
                <span>Total de registros: <strong>{registrosFiltrados.length}</strong></span>
              </div>
              <div className="flex items-center gap-2">
                <CheckSquare className="h-4 w-4 text-green-600" />
                <span>Presenças: <strong>{registrosFiltrados.filter(r => r.presente).length}</strong></span>
              </div>
              <div className="flex items-center gap-2">
                <XCircle className="h-4 w-4 text-red-600" />
                <span>Ausências: <strong>{registrosFiltrados.filter(r => !r.presente).length}</strong></span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}