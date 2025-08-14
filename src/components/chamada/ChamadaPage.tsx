import { useState } from 'react'
import { useKV } from '@github/spark/hooks'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { toast } from 'sonner'
import { CheckSquare, Clock, Users, Save } from '@phosphor-icons/react'
import { User } from '../../App'

interface ChamadaPageProps {
  user: User
}

interface RegistroPresenca {
  id: string
  atividadeId: string
  alunoId: string
  presente: boolean
  data: string
  professorId: string
}

export function ChamadaPage({ user }: ChamadaPageProps) {
  const [atividades] = useKV('atividades', [])
  const [alunos] = useKV('alunos', [])
  const [registros, setRegistros] = useKV<RegistroPresenca[]>('chamadas', [])
  
  const [atividadeSelecionada, setAtividadeSelecionada] = useState('selecionar')
  const [presencas, setPresencas] = useState<Record<string, boolean>>({})
  const [salvando, setSalvando] = useState(false)

  const getAtividadesDisponiveis = () => {
    if (user.role === 'ADM') {
      return atividades
    }
    return atividades.filter((atividade: any) => atividade.professorId === user.id)
  }

  const getAlunosDaTurma = () => {
    if (!atividadeSelecionada || atividadeSelecionada === 'selecionar') return []
    
    const atividade = atividades.find((a: any) => a.id === atividadeSelecionada)
    if (!atividade) return []
    
    return alunos.filter((aluno: any) => aluno.turmaId === atividade.turmaId)
  }

  const getRegistrosExistentes = () => {
    return registros.filter((registro) => 
      registro.atividadeId === atividadeSelecionada
    )
  }

  const handleAtividadeChange = (atividadeId: string) => {
    setAtividadeSelecionada(atividadeId)
    
    // Carregar presenças existentes
    const registrosExistentes = registros.filter((registro) => 
      registro.atividadeId === atividadeId
    )
    
    const presencasExistentes: Record<string, boolean> = {}
    registrosExistentes.forEach((registro) => {
      presencasExistentes[registro.alunoId] = registro.presente
    })
    
    setPresencas(presencasExistentes)
  }

  const handlePresencaChange = (alunoId: string, presente: boolean) => {
    setPresencas(prev => ({
      ...prev,
      [alunoId]: presente
    }))
  }

  const handleSalvarChamada = async () => {
    if (!atividadeSelecionada || atividadeSelecionada === 'selecionar') {
      toast.error('Selecione uma atividade')
      return
    }

    setSalvando(true)
    
    try {
      // Remover registros existentes desta atividade
      const registrosFiltrados = registros.filter((registro) => 
        registro.atividadeId !== atividadeSelecionada
      )
      
      // Criar novos registros
      const alunosDaTurma = getAlunosDaTurma()
      const novosRegistros: RegistroPresenca[] = alunosDaTurma.map((aluno: any) => ({
        id: `${atividadeSelecionada}-${aluno.id}-${Date.now()}`,
        atividadeId: atividadeSelecionada,
        alunoId: aluno.id,
        presente: presencas[aluno.id] || false,
        data: new Date().toISOString().split('T')[0],
        professorId: user.id
      }))
      
      // Salvar todos os registros
      setRegistros([...registrosFiltrados, ...novosRegistros])
      
      const totalPresentes = Object.values(presencas).filter(Boolean).length
      const totalAlunos = alunosDaTurma.length
      
      toast.success(`Chamada salva! ${totalPresentes}/${totalAlunos} alunos presentes`)
    } catch (error) {
      toast.error('Erro ao salvar chamada')
    } finally {
      setSalvando(false)
    }
  }

  const calcularPontuacao = (alunoId: string) => {
    if (!atividadeSelecionada) return 0
    
    const atividade = atividades.find((a: any) => a.id === atividadeSelecionada)
    if (!atividade) return 0
    
    const registrosAluno = registros.filter((registro) => 
      registro.alunoId === alunoId && registro.atividadeId === atividadeSelecionada
    )
    
    if (registrosAluno.length === 0) return 0
    
    const presente = registrosAluno[0].presente
    if (!presente) return 0
    
    // Cálculo proporcional baseado nas aulas necessárias vs previstas
    const fatorPresenca = atividade.aulasNecessarias / atividade.aulasPrevistas
    return Math.round((atividade.pontosMaximos * fatorPresenca) * 100) / 100
  }

  const atividadesDisponiveis = getAtividadesDisponiveis()
  const alunosDaTurma = getAlunosDaTurma()
  const atividadeAtual = atividades.find((a: any) => a.id === atividadeSelecionada)
  const jaTemRegistros = getRegistrosExistentes().length > 0

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Lançamento de Chamada</h1>
          <p className="text-muted-foreground">Registre a presença dos alunos nas atividades</p>
        </div>
        
        {atividadeSelecionada && (
          <Button onClick={handleSalvarChamada} disabled={salvando}>
            <Save className="mr-2 h-4 w-4" />
            {salvando ? 'Salvando...' : 'Salvar Chamada'}
          </Button>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckSquare className="h-5 w-5" />
            Selecionar Atividade
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Select value={atividadeSelecionada} onValueChange={handleAtividadeChange}>
            <SelectTrigger>
              <SelectValue placeholder="Selecione uma atividade para lançar a chamada" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="selecionar" disabled>Selecione uma atividade</SelectItem>
              {atividadesDisponiveis.map((atividade: any) => (
                <SelectItem key={atividade.id} value={atividade.id}>
                  <div className="flex items-center gap-2">
                    <span>{atividade.nome}</span>
                    <Badge variant="outline">{atividade.turmaNome}</Badge>
                    <Badge variant="secondary">{atividade.tipo}</Badge>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          {atividadeAtual && (
            <div className="mt-4 p-4 bg-muted rounded-lg">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">Turma:</span>
                  <p className="font-medium">{atividadeAtual.turmaNome}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Data:</span>
                  <p className="font-medium">
                    {new Date(atividadeAtual.data).toLocaleDateString('pt-BR')}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">Aulas:</span>
                  <p className="font-medium">
                    {atividadeAtual.aulasNecessarias}/{atividadeAtual.aulasPrevistas}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">Pontos máximos:</span>
                  <p className="font-medium">{atividadeAtual.pontosMaximos}</p>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {atividadeSelecionada && alunosDaTurma.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Lista de Presença
              </CardTitle>
              {jaTemRegistros && (
                <Badge variant="outline" className="text-xs">
                  <Clock className="h-3 w-3 mr-1" />
                  Já registrado
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {alunosDaTurma.map((aluno: any) => {
                const presente = presencas[aluno.id] || false
                const pontos = calcularPontuacao(aluno.id)
                
                return (
                  <div
                    key={aluno.id}
                    className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <Checkbox
                        checked={presente}
                        onCheckedChange={(checked) => 
                          handlePresencaChange(aluno.id, checked as boolean)
                        }
                        className="h-5 w-5"
                      />
                      <div>
                        <p className="font-medium">{aluno.nome}</p>
                        {aluno.email && (
                          <p className="text-sm text-muted-foreground">{aluno.email}</p>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      {pontos > 0 && (
                        <Badge variant="outline" className="text-xs">
                          {pontos} pts
                        </Badge>
                      )}
                      <Badge variant={presente ? 'default' : 'secondary'}>
                        {presente ? 'Presente' : 'Ausente'}
                      </Badge>
                    </div>
                  </div>
                )
              })}
            </div>
            
            <div className="mt-6 p-4 bg-muted rounded-lg">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">Resumo da Chamada:</span>
                <div className="flex gap-4 text-sm">
                  <span>
                    Presentes: <strong>{Object.values(presencas).filter(Boolean).length}</strong>
                  </span>
                  <span>
                    Total: <strong>{alunosDaTurma.length}</strong>
                  </span>
                  <span>
                    Taxa: <strong>
                      {alunosDaTurma.length > 0 
                        ? Math.round((Object.values(presencas).filter(Boolean).length / alunosDaTurma.length) * 100)
                        : 0
                      }%
                    </strong>
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {atividadeSelecionada && alunosDaTurma.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-8">
            <Users className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground text-center">
              Nenhum aluno encontrado nesta turma
            </p>
            <p className="text-sm text-muted-foreground mt-2">
              Verifique se há alunos cadastrados na turma da atividade selecionada
            </p>
          </CardContent>
        </Card>
      )}

      {!atividadeSelecionada && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-8">
            <CheckSquare className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground text-center">
              Selecione uma atividade para começar o lançamento da chamada
            </p>
            {atividadesDisponiveis.length === 0 && (
              <p className="text-sm text-muted-foreground mt-2">
                Nenhuma atividade disponível. Crie uma atividade primeiro.
              </p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}