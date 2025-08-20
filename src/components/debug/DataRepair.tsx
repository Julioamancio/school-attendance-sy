import { useState } from 'react'
import { useKV } from '@github/spark/hooks'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Progress } from '@/components/ui/progress'
import { Wrench, CheckCircle, AlertTriangle, RefreshCcw } from '@phosphor-icons/react'
import { toast } from 'sonner'

interface Turma {
  id: string
  nome: string
  etapa: number
  turno: 'matutino' | 'vespertino' | 'noturno'
  totalAlunos: number
}

interface Aluno {
  id: string
  nome: string
  turmaId: string
}

interface Atividade {
  id: string
  nome: string
  tipo: 'comum' | 'participacao'
  pontosTotais: number
  etapa: number
  turmaId: string
  quantidadeAulas?: number
  diaSemana?: string
  dataInicio?: string
  dataFim?: string
}

interface RegistroChamada {
  id: string
  alunoId: string
  atividadeId: string
  turmaId: string
  data: string
  presente: boolean
  pontosGanhos: number
  etapa: number
}

export function DataRepair() {
  const [turmas, setTurmas] = useKV<Turma[]>('turmas', [])
  const [alunos, setAlunos] = useKV<Aluno[]>('alunos', [])
  const [atividades, setAtividades] = useKV<Atividade[]>('atividades', [])
  const [chamadas, setChamadas] = useKV<RegistroChamada[]>('chamadas', [])
  
  const [repairing, setRepairing] = useState(false)
  const [progress, setProgress] = useState(0)
  const [repairLog, setRepairLog] = useState<string[]>([])

  const log = (message: string) => {
    setRepairLog(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`])
  }

  const repairTotalAlunos = async () => {
    log('Reparando contagem de alunos nas turmas...')
    
    const turmasAtualizadas = turmas.map(turma => {
      const alunosDaTurma = alunos.filter(aluno => aluno.turmaId === turma.id)
      const novoTotal = alunosDaTurma.length
      
      if (turma.totalAlunos !== novoTotal) {
        log(`Turma ${turma.nome}: ${turma.totalAlunos} → ${novoTotal} alunos`)
        return { ...turma, totalAlunos: novoTotal }
      }
      
      return turma
    })
    
    await setTurmas(turmasAtualizadas)
    log('Contagem de alunos reparada com sucesso')
  }

  const repairOrphanedAlunos = async () => {
    log('Removendo alunos órfãos (sem turma válida)...')
    
    const turmaIds = new Set(turmas.map(t => t.id))
    const alunosValidos = alunos.filter(aluno => {
      if (!turmaIds.has(aluno.turmaId)) {
        log(`Removendo aluno órfão: ${aluno.nome} (turma ${aluno.turmaId} não existe)`)
        return false
      }
      return true
    })
    
    if (alunosValidos.length !== alunos.length) {
      await setAlunos(alunosValidos)
      log(`${alunos.length - alunosValidos.length} alunos órfãos removidos`)
    }
  }

  const repairOrphanedAtividades = async () => {
    log('Removendo atividades órfãs (sem turma válida)...')
    
    const turmaIds = new Set(turmas.map(t => t.id))
    const atividadesValidas = atividades.filter(atividade => {
      if (!turmaIds.has(atividade.turmaId)) {
        log(`Removendo atividade órfã: ${atividade.nome} (turma ${atividade.turmaId} não existe)`)
        return false
      }
      return true
    })
    
    if (atividadesValidas.length !== atividades.length) {
      await setAtividades(atividadesValidas)
      log(`${atividades.length - atividadesValidas.length} atividades órfãs removidas`)
    }
  }

  const repairOrphanedChamadas = async () => {
    log('Removendo chamadas órfãs...')
    
    const turmaIds = new Set(turmas.map(t => t.id))
    const alunoIds = new Set(alunos.map(a => a.id))
    const atividadeIds = new Set(atividades.map(a => a.id))
    
    const chamadasValidas = chamadas.filter(chamada => {
      if (!turmaIds.has(chamada.turmaId)) {
        log(`Removendo chamada: turma ${chamada.turmaId} não existe`)
        return false
      }
      if (!alunoIds.has(chamada.alunoId)) {
        log(`Removendo chamada: aluno ${chamada.alunoId} não existe`)
        return false
      }
      if (!atividadeIds.has(chamada.atividadeId)) {
        log(`Removendo chamada: atividade ${chamada.atividadeId} não existe`)
        return false
      }
      return true
    })
    
    if (chamadasValidas.length !== chamadas.length) {
      await setChamadas(chamadasValidas)
      log(`${chamadas.length - chamadasValidas.length} chamadas órfãs removidas`)
    }
  }

  const recalculatePontos = async () => {
    log('Recalculando pontos das chamadas...')
    
    const chamadasAtualizadas = chamadas.map(chamada => {
      const atividade = atividades.find(a => a.id === chamada.atividadeId)
      if (!atividade) return chamada
      
      let pontosCorretos = 0
      if (chamada.presente && atividade.tipo === 'participacao') {
        pontosCorretos = atividade.quantidadeAulas ? 
          atividade.pontosTotais / atividade.quantidadeAulas : 
          atividade.pontosTotais
      }
      
      if (chamada.pontosGanhos !== pontosCorretos) {
        log(`Chamada ${chamada.id}: ${chamada.pontosGanhos} → ${pontosCorretos} pontos`)
        return { ...chamada, pontosGanhos: pontosCorretos }
      }
      
      return chamada
    })
    
    await setChamadas(chamadasAtualizadas)
    log('Pontos recalculados com sucesso')
  }

  const removeDuplicates = async () => {
    log('Removendo duplicatas...')
    
    // Remover duplicatas de alunos
    const alunosUnicos = alunos.filter((aluno, index, self) => 
      index === self.findIndex(a => a.id === aluno.id)
    )
    if (alunosUnicos.length !== alunos.length) {
      await setAlunos(alunosUnicos)
      log(`${alunos.length - alunosUnicos.length} alunos duplicados removidos`)
    }

    // Remover duplicatas de atividades
    const atividadesUnicas = atividades.filter((atividade, index, self) => 
      index === self.findIndex(a => a.id === atividade.id)
    )
    if (atividadesUnicas.length !== atividades.length) {
      await setAtividades(atividadesUnicas)
      log(`${atividades.length - atividadesUnicas.length} atividades duplicadas removidas`)
    }

    // Remover duplicatas de chamadas
    const chamadasUnicas = chamadas.filter((chamada, index, self) => 
      index === self.findIndex(c => c.id === chamada.id)
    )
    if (chamadasUnicas.length !== chamadas.length) {
      await setChamadas(chamadasUnicas)
      log(`${chamadas.length - chamadasUnicas.length} chamadas duplicadas removidas`)
    }
  }

  const runFullRepair = async () => {
    setRepairing(true)
    setProgress(0)
    setRepairLog([])
    
    try {
      log('Iniciando reparo completo dos dados...')
      
      setProgress(10)
      await removeDuplicates()
      
      setProgress(25)
      await repairOrphanedChamadas()
      
      setProgress(40)
      await repairOrphanedAtividades()
      
      setProgress(55)
      await repairOrphanedAlunos()
      
      setProgress(70)
      await repairTotalAlunos()
      
      setProgress(85)
      await recalculatePontos()
      
      setProgress(100)
      log('Reparo completo finalizado com sucesso!')
      
      toast.success('Dados reparados com sucesso!')
      
    } catch (error) {
      log(`Erro durante o reparo: ${error}`)
      toast.error('Erro durante o reparo dos dados')
    } finally {
      setRepairing(false)
    }
  }

  const issuesDetected = [
    {
      title: 'Contagem de Alunos',
      issue: turmas.some(t => t.totalAlunos !== alunos.filter(a => a.turmaId === t.id).length),
      description: 'Algumas turmas têm contagem incorreta de alunos'
    },
    {
      title: 'Alunos Órfãos',
      issue: alunos.some(a => !turmas.find(t => t.id === a.turmaId)),
      description: 'Existem alunos vinculados a turmas que não existem'
    },
    {
      title: 'Atividades Órfãs',
      issue: atividades.some(a => !turmas.find(t => t.id === a.turmaId)),
      description: 'Existem atividades vinculadas a turmas que não existem'
    },
    {
      title: 'Chamadas Órfãs',
      issue: chamadas.some(c => 
        !turmas.find(t => t.id === c.turmaId) ||
        !alunos.find(a => a.id === c.alunoId) ||
        !atividades.find(a => a.id === c.atividadeId)
      ),
      description: 'Existem chamadas vinculadas a dados que não existem'
    }
  ]

  const hasIssues = issuesDetected.some(i => i.issue)

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wrench className="w-5 h-5" />
            Reparo de Dados
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {hasIssues ? (
            <Alert className="border-yellow-200 bg-yellow-50">
              <AlertTriangle className="h-4 w-4 text-yellow-600" />
              <AlertDescription className="text-yellow-800">
                Problemas detectados nos dados. Execute o reparo para corrigir automaticamente.
              </AlertDescription>
            </Alert>
          ) : (
            <Alert className="border-green-200 bg-green-50">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-800">
                Nenhum problema detectado nos dados. Tudo está consistente!
              </AlertDescription>
            </Alert>
          )}

          <div className="grid gap-3">
            {issuesDetected.map((item, index) => (
              <div key={index} className={`flex items-center justify-between p-3 border rounded-lg ${
                item.issue ? 'border-yellow-200 bg-yellow-50' : 'border-green-200 bg-green-50'
              }`}>
                <div className="flex items-center gap-2">
                  {item.issue ? (
                    <AlertTriangle className="w-4 h-4 text-yellow-600" />
                  ) : (
                    <CheckCircle className="w-4 h-4 text-green-600" />
                  )}
                  <div>
                    <p className="font-medium text-sm">{item.title}</p>
                    <p className="text-xs text-muted-foreground">{item.description}</p>
                  </div>
                </div>
                {item.issue && (
                  <span className="px-2 py-1 bg-yellow-100 text-yellow-800 text-xs rounded">
                    Requer correção
                  </span>
                )}
              </div>
            ))}
          </div>

          {repairing && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span>Reparando dados...</span>
                <span>{progress}%</span>
              </div>
              <Progress value={progress} className="w-full" />
            </div>
          )}

          <div className="flex gap-3">
            <Button
              onClick={runFullRepair}
              disabled={repairing || !hasIssues}
              className="flex-1"
            >
              <Wrench className={`w-4 h-4 mr-2 ${repairing ? 'animate-spin' : ''}`} />
              {repairing ? 'Reparando...' : 'Executar Reparo Completo'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {repairLog.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Log de Reparo</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="bg-muted p-3 rounded-lg max-h-64 overflow-y-auto">
              <pre className="text-xs font-mono whitespace-pre-wrap">
                {repairLog.join('\n')}
              </pre>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}