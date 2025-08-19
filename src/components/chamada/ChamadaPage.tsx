import { useState, useEffect } from 'react'
import { useKV } from '@github/spark/hooks'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toast } from 'sonner'
import { CheckSquare, Clock, Users, Save, CheckCircle, XCircle, Calendar } from '@phosphor-icons/react'
import { User } from '../../App'

interface ChamadaPageProps {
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
  etapa?: number
}

interface Atividade {
  id: string
  nome: string
  descricao: string
  turmaId: string
  turmaNome: string
  tipo: 'Comum' | 'Participação'
  valorTotal: number
  etapa: number
  quantidadeAulas: number
  diaSemana: string
  dataInicial: string
  dataFinal: string
  professorId: string
  professorNome: string
  createdAt: string
}

interface Chamada {
  id: string
  atividadeId: string
  turmaId: string
  data: string
  presencas: Record<string, boolean>
  pontosAtribuidos: Record<string, number>
  etapa: number
  tipo: 'normal' | 'lote' | '80%'
  createdAt: string
  createdBy: string
}

export function ChamadaPage({ user }: ChamadaPageProps) {
  const [turmas] = useKV<Turma[]>('turmas', [])
  const [alunos] = useKV<Aluno[]>('alunos', [])
  const [atividades] = useKV<Atividade[]>('atividades', [])
  const [chamadas, setChamadas] = useKV<Chamada[]>('chamadas', [])
  
  const [turmaSelected, setTurmaSelected] = useState<string>('')
  const [atividadeSelected, setAtividadeSelected] = useState<string>('')
  const [presencas, setPresencas] = useState<Record<string, boolean>>({})
  const [dataChamada, setDataChamada] = useState(new Date().toISOString().split('T')[0])
  const [loading, setLoading] = useState(false)

  // Get filtered data
  const turmasFiltered = user.role === 'PROFESSOR' 
    ? turmas.filter(t => user.turmasVinculadas?.includes(t.id))
    : turmas

  const alunosTurma = turmaSelected 
    ? alunos.filter(a => a.turmaId === turmaSelected)
    : []

  const atividadesTurma = turmaSelected 
    ? atividades.filter(a => a.turmaId === turmaSelected)
    : []

  const atividadeSelecionada = atividades.find(a => a.id === atividadeSelected)

  // Reset states when turma changes
  useEffect(() => {
    setAtividadeSelected('')
    setPresencas({})
  }, [turmaSelected])

  // Initialize presencas when atividade changes
  useEffect(() => {
    if (atividadeSelected && alunosTurma.length > 0) {
      const initialPresencas: Record<string, boolean> = {}
      alunosTurma.forEach(aluno => {
        initialPresencas[aluno.id] = false
      })
      setPresencas(initialPresencas)
    }
  }, [atividadeSelected, alunosTurma])

  const handlePresencaChange = (alunoId: string, presente: boolean) => {
    setPresencas(prev => ({
      ...prev,
      [alunoId]: presente
    }))
  }

  const calcularPontos = (presente: boolean): number => {
    if (!atividadeSelecionada || !presente) return 0
    
    if (atividadeSelecionada.tipo === 'Participação') {
      return Math.round((atividadeSelecionada.valorTotal / atividadeSelecionada.quantidadeAulas) * 100) / 100
    }
    
    return 0
  }

  const handleSalvarChamada = async () => {
    if (!turmaSelected || !atividadeSelected || !dataChamada) {
      toast.error('Preencha todos os campos obrigatórios')
      return
    }

    if (!atividadeSelecionada) {
      toast.error('Atividade não encontrada')
      return
    }

    // Check if attendance already exists for this date and activity
    const chamadaExistente = chamadas.find(c => 
      c.atividadeId === atividadeSelected && 
      c.data === dataChamada
    )

    if (chamadaExistente) {
      toast.error('Já existe uma chamada para esta atividade nesta data')
      return
    }

    setLoading(true)
    
    try {
      const pontosAtribuidos: Record<string, number> = {}
      
      Object.entries(presencas).forEach(([alunoId, presente]) => {
        pontosAtribuidos[alunoId] = calcularPontos(presente)
      })

      const novaChamada: Chamada = {
        id: `chamada_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        atividadeId: atividadeSelected,
        turmaId: turmaSelected,
        data: dataChamada,
        presencas,
        pontosAtribuidos,
        etapa: atividadeSelecionada.etapa,
        tipo: 'normal',
        createdAt: new Date().toISOString(),
        createdBy: user.id
      }

      await setChamadas(current => [...current, novaChamada])
      
      toast.success('Chamada salva com sucesso!')
      setPresencas({})
      setAtividadeSelected('')
      
    } catch (error) {
      console.error('Erro ao salvar chamada:', error)
      toast.error('Erro ao salvar chamada')
    } finally {
      setLoading(false)
    }
  }

  const selectAllPresente = () => {
    const allPresente: Record<string, boolean> = {}
    alunosTurma.forEach(aluno => {
      allPresente[aluno.id] = true
    })
    setPresencas(allPresente)
  }

  const selectAllAusente = () => {
    const allAusente: Record<string, boolean> = {}
    alunosTurma.forEach(aluno => {
      allAusente[aluno.id] = false
    })
    setPresencas(allAusente)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <CheckSquare className="w-8 h-8 text-primary" />
        <div>
          <h1 className="text-2xl font-bold text-foreground">Lançamento de Chamada</h1>
          <p className="text-muted-foreground">Registre a presença dos alunos</p>
        </div>
      </div>

      <Tabs defaultValue="normal" className="space-y-6">
        <TabsList className="grid w-full grid-cols-1 max-w-md">
          <TabsTrigger value="normal">Chamada Normal</TabsTrigger>
        </TabsList>

        <TabsContent value="normal" className="space-y-6">
          {/* Filtros */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5" />
                Seleção de Turma e Atividade
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="turma">Turma</Label>
                  <Select value={turmaSelected} onValueChange={setTurmaSelected}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione uma turma" />
                    </SelectTrigger>
                    <SelectContent>
                      {turmasFiltered.map((turma) => (
                        <SelectItem key={turma.id} value={turma.id}>
                          {turma.nome} - {turma.ano} ({turma.periodo})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="atividade">Atividade</Label>
                  <Select 
                    value={atividadeSelected} 
                    onValueChange={setAtividadeSelected}
                    disabled={!turmaSelected}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione uma atividade" />
                    </SelectTrigger>
                    <SelectContent>
                      {atividadesTurma.map((atividade) => (
                        <SelectItem key={atividade.id} value={atividade.id}>
                          {atividade.nome} - Etapa {atividade.etapa} ({atividade.tipo})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="data">Data da Chamada</Label>
                  <Input
                    id="data"
                    type="date"
                    value={dataChamada}
                    onChange={(e) => setDataChamada(e.target.value)}
                  />
                </div>
              </div>

              {atividadeSelecionada && (
                <div className="p-4 bg-muted rounded-lg">
                  <h4 className="font-medium mb-2">Informações da Atividade</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">Tipo:</span>
                      <Badge variant="outline" className="ml-2">
                        {atividadeSelecionada.tipo}
                      </Badge>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Valor Total:</span>
                      <span className="ml-2 font-medium">{atividadeSelecionada.valorTotal} pts</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Etapa:</span>
                      <span className="ml-2 font-medium">{atividadeSelecionada.etapa}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Aulas:</span>
                      <span className="ml-2 font-medium">{atividadeSelecionada.quantidadeAulas}</span>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Lista de Alunos */}
          {alunosTurma.length > 0 && atividadeSelected && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="w-5 h-5" />
                    Lista de Presença - {alunosTurma.length} alunos
                  </CardTitle>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={selectAllPresente}
                      className="flex items-center gap-2"
                    >
                      <CheckCircle className="w-4 h-4" />
                      Todos Presentes
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={selectAllAusente}
                      className="flex items-center gap-2"
                    >
                      <XCircle className="w-4 h-4" />
                      Todos Ausentes
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {alunosTurma.map((aluno) => {
                    const presente = presencas[aluno.id] || false
                    const pontos = calcularPontos(presente)
                    
                    return (
                      <div
                        key={aluno.id}
                        className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <Checkbox
                            checked={presente}
                            onCheckedChange={(checked) => 
                              handlePresencaChange(aluno.id, checked as boolean)
                            }
                          />
                          <div>
                            <p className="font-medium text-foreground">{aluno.nome}</p>
                            <p className="text-sm text-muted-foreground">{aluno.email}</p>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          {atividadeSelecionada?.tipo === 'Participação' && (
                            <Badge variant={presente ? "default" : "secondary"}>
                              {pontos.toFixed(2)} pts
                            </Badge>
                          )}
                          <Badge variant={presente ? "default" : "destructive"}>
                            {presente ? 'Presente' : 'Ausente'}
                          </Badge>
                        </div>
                      </div>
                    )
                  })}
                </div>
                
                <div className="mt-6 pt-4 border-t">
                  <Button
                    onClick={handleSalvarChamada}
                    disabled={loading || !turmaSelected || !atividadeSelected}
                    className="w-full"
                  >
                    <Save className="w-4 h-4 mr-2" />
                    {loading ? 'Salvando...' : 'Salvar Chamada'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Empty States */}
          {!turmaSelected && (
            <Card>
              <CardContent className="text-center py-8">
                <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">Selecione uma turma</h3>
                <p className="text-muted-foreground">
                  Escolha uma turma para começar o lançamento da chamada
                </p>
              </CardContent>
            </Card>
          )}

          {turmaSelected && atividadesTurma.length === 0 && (
            <Card>
              <CardContent className="text-center py-8">
                <Calendar className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">Nenhuma atividade encontrada</h3>
                <p className="text-muted-foreground">
                  Esta turma não possui atividades cadastradas
                </p>
              </CardContent>
            </Card>
          )}

          {turmaSelected && alunosTurma.length === 0 && (
            <Card>
              <CardContent className="text-center py-8">
                <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">Nenhum aluno encontrado</h3>
                <p className="text-muted-foreground">
                  Esta turma não possui alunos cadastrados
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}