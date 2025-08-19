import { useKV } from '@github/spark/hooks'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { 
  Users, 
  GraduationCap, 
  Student, 
  ClipboardText, 
  CheckSquare,
  TrendingUp,
  TrendUp,
  ArrowRight
} from '@phosphor-icons/react'
import { User } from '../../App'
import { useErrorHandler } from '../../hooks/useErrorHandler'
import { DataStateWrapper } from '../common/LoadingStates'
import { DataCleanup } from '../debug/DataCleanup'
import { DebugInfo } from '../debug/DebugInfo'
import { useEffect, useState } from 'react'

interface DashboardProps {
  user: User
  onPageChange?: (page: 'analytics') => void
}

export function Dashboard({ user, onPageChange }: DashboardProps) {
  const [turmas] = useKV('turmas', [])
  const [professores] = useKV('professores', [])
  const [alunos] = useKV('alunos', [])
  const [atividades] = useKV('atividades', [])
  const [chamadas] = useKV('chamadas', [])
  
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const { handleError } = useErrorHandler()

  // Simulate data loading with error handling
  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        setIsLoading(true)
        setError(null)
        
        // Verificar e limpar dados inconsistentes
        const chamadasBrutas = await spark.kv.get('chamadas')
        console.log('📊 Verificando dados de chamada no KV:', {
          tipo: typeof chamadasBrutas,
          length: Array.isArray(chamadasBrutas) ? chamadasBrutas.length : 'N/A',
          dados: chamadasBrutas
        })
        
        // Se há dados de chamada inconsistentes ou de teste, limpar
        if (Array.isArray(chamadasBrutas) && chamadasBrutas.length > 0) {
          const chamadasValidas = chamadasBrutas.filter(c => 
            c && 
            typeof c === 'object' && 
            c.id && 
            c.atividadeId && 
            c.alunoId && 
            c.data && 
            typeof c.presente === 'boolean' &&
            c.tipo &&
            typeof c.etapa === 'number'
          )
          
          console.log('🔍 Validação de dados:', {
            totalOriginal: chamadasBrutas.length,
            totalValido: chamadasValidas.length,
            removidos: chamadasBrutas.length - chamadasValidas.length
          })
          
          // Se há dados inválidos, limpar o KV
          if (chamadasValidas.length !== chamadasBrutas.length) {
            console.log('🧹 Limpando dados inconsistentes...')
            await spark.kv.set('chamadas', chamadasValidas)
          }
        }
        
        // Simulate a brief loading time to show loading state
        await new Promise(resolve => setTimeout(resolve, 300))
        
        // Check if critical data is missing
        if (!Array.isArray(turmas) && turmas !== null) {
          throw new Error('Dados de turmas corrompidos')
        }
        
        setIsLoading(false)
      } catch (err) {
        const errorInfo = handleError(err, 'load-dashboard')
        setError('Erro ao carregar dados do dashboard')
        setIsLoading(false)
      }
    }

    loadDashboardData()
  }, [turmas, handleError])

  const retryLoadData = () => {
    setError(null)
    setIsLoading(true)
    // Force re-render to trigger useEffect
    setTimeout(() => setIsLoading(false), 1000)
  }

  // Ensure arrays are never null/undefined
  const safeTurmas = Array.isArray(turmas) ? turmas : []
  const safeProfessores = Array.isArray(professores) ? professores : []
  const safeAlunos = Array.isArray(alunos) ? alunos : []
  const safeAtividades = Array.isArray(atividades) ? atividades : []
  const safeChamadas = Array.isArray(chamadas) ? chamadas : []

  // Filtrar atividades do usuário
  const atividadesDoUsuario = user.role === 'ADM' 
    ? safeAtividades 
    : safeAtividades.filter((atividade: any) => 
        user.turmasVinculadas?.includes(atividade.turmaId)
      )

  // Filtrar registros de chamada por usuário 
  const chamadasDoUsuario = user.role === 'ADM' 
    ? safeChamadas 
    : safeChamadas.filter((chamada: any) => {
        // Para professores, verificar se a atividade pertence a uma turma vinculada
        const atividade = safeAtividades.find((a: any) => a.id === chamada.atividadeId)
        return atividade && user.turmasVinculadas?.includes(atividade.turmaId)
      })

  // Debug para entender os dados
  useEffect(() => {
    console.log('📊 DASHBOARD - DADOS RECEBIDOS:', {
      chamadas: {
        tipo: typeof chamadas,
        length: Array.isArray(chamadas) ? chamadas.length : 'N/A',
        exemplos: Array.isArray(chamadas) ? chamadas.slice(0, 3).map(c => ({
          id: c.id?.substring(0, 20),
          presente: c.presente,
          data: c.data,
          tipo: c.tipo,
          atividade: c.atividadeId
        })) : 'N/A'
      },
      atividades: {
        length: Array.isArray(atividades) ? atividades.length : 'N/A'
      },
      usuario: {
        role: user.role,
        turmasVinculadas: user.turmasVinculadas
      }
    })
  }, [chamadas, atividades, user])

  // Contar sessões de chamada únicas (contando por atividade + data)
  const contarSessoesChamada = () => {
    // Verificar se há dados reais
    if (!Array.isArray(chamadas) || chamadas.length === 0) {
      console.log('📊 Nenhuma chamada encontrada no KV:', { 
        tipo: typeof chamadas, 
        length: Array.isArray(chamadas) ? chamadas.length : 'N/A' 
      })
      return 0
    }

    const sessoesUnicas = new Set()
    
    // Agrupar por atividade + data + tipo para contar sessões únicas
    chamadasDoUsuario.forEach((chamada: any) => {
      if (chamada && chamada.atividadeId && chamada.data && chamada.tipo) {
        // Criar chave única para sessão
        const chaveUnica = `${chamada.atividadeId}-${chamada.data}-${chamada.tipo}`
        sessoesUnicas.add(chaveUnica)
      }
    })
    
    const resultado = sessoesUnicas.size
    
    // Debug para entender os dados
    console.log('📊 CONTAGEM DE CHAMADAS:', {
      totalRegistrosBrutos: safeChamadas.length,
      registrosDoUsuario: chamadasDoUsuario.length,
      sessoesUnicas: resultado,
      dadosValidos: chamadasDoUsuario.filter(c => c?.atividadeId && c?.data && c?.tipo).length,
      exemploRegistros: chamadasDoUsuario.slice(0, 3).map(c => ({
        atividade: c?.atividadeId,
        data: c?.data,
        tipo: c?.tipo,
        presente: c?.presente
      })),
      todasAsSessoes: Array.from(sessoesUnicas).slice(0, 5)
    })
    
    return resultado
  }

  // Calcular taxa de presença baseada nas chamadas do usuário
  const calcularTaxaPresenca = () => {
    if (chamadasDoUsuario.length === 0) return '0%'
    
    let totalPresencas = 0
    let totalRegistros = 0
    
    chamadasDoUsuario.forEach((chamada: any) => {
      if (chamada && typeof chamada.presente === 'boolean') {
        if (chamada.presente) totalPresencas++
        totalRegistros++
      }
    })
    
    // Debug para entender os dados de presença
    console.log('📈 Dados de presença:', {
      totalPresencas,
      totalRegistros,
      porcentagem: totalRegistros > 0 ? Math.round((totalPresencas / totalRegistros) * 100) : 0,
      detalhes: {
        presentes: chamadasDoUsuario.filter(c => c?.presente === true).length,
        ausentes: chamadasDoUsuario.filter(c => c?.presente === false).length,
        indefinidos: chamadasDoUsuario.filter(c => typeof c?.presente !== 'boolean').length
      }
    })
    
    if (totalRegistros === 0) return '0%'
    return Math.round((totalPresencas / totalRegistros) * 100) + '%'
  }

  // Calcular pontos totais das atividades de participação
  const calcularPontosTotais = () => {
    let pontosTotal = 0
    
    chamadasDoUsuario.forEach((chamada: any) => {
      if (chamada && chamada.presente) {
        const atividade = safeAtividades.find((a: any) => a.id === chamada.atividadeId)
        if (atividade && atividade.tipo === 'Participação') {
          const pontosPorPresenca = atividade.pontosMaximos / atividade.quantidadeAulas
          pontosTotal += pontosPorPresenca
        }
      }
    })
    
    console.log('💯 Cálculo de pontos:', {
      pontosTotal: Math.round(pontosTotal * 100) / 100,
      registrosComPontos: chamadasDoUsuario.filter(c => {
        const atividade = safeAtividades.find((a: any) => a.id === c?.atividadeId)
        return c?.presente && atividade?.tipo === 'Participação'
      }).length
    })
    
    return Math.round(pontosTotal * 100) / 100
  }

  const stats = [
    {
      title: 'Total de Turmas',
      value: safeTurmas.length,
      icon: <Users className="h-6 w-6 text-primary" />,
      description: 'Turmas cadastradas',
      show: user.role === 'ADM'
    },
    {
      title: 'Professores',
      value: safeProfessores.length,
      icon: <GraduationCap className="h-6 w-6 text-accent" />,
      description: 'Professores ativos',
      show: user.role === 'ADM'
    },
    {
      title: 'Alunos',
      value: safeAlunos.length,
      icon: <Student className="h-6 w-6 text-secondary" />,
      description: 'Alunos matriculados',
      show: true
    },
    {
      title: 'Atividades',
      value: atividadesDoUsuario.length,
      icon: <ClipboardText className="h-6 w-6 text-muted-foreground" />,
      description: user.role === 'ADM' ? 'Total de atividades' : 'Suas atividades',
      show: true
    },
    {
      title: 'Chamadas Realizadas',
      value: contarSessoesChamada(),
      icon: <CheckSquare className="h-6 w-6 text-green-600" />,
      description: `${chamadasDoUsuario.length} registros de presença`,
      show: true
    },
    {
      title: 'Taxa de Presença',
      value: calcularTaxaPresenca(),
      icon: <TrendingUp className="h-6 w-6 text-blue-600" />,
      description: chamadasDoUsuario.length > 0 ? 'Média geral' : 'Nenhuma chamada lançada',
      show: true
    },
    {
      title: 'Pontos Gerados',
      value: calcularPontosTotais(),
      icon: <TrendUp className="h-6 w-6 text-purple-600" />,
      description: 'Pontos de participação',
      show: chamadasDoUsuario.length > 0
    }
  ]

  const visibleStats = stats.filter(stat => stat.show)

  return (
    <DataStateWrapper
      loading={isLoading}
      error={error}
      empty={false}
      onRetry={retryLoadData}
      loadingType="skeleton"
    >
      <div className="space-y-6">
        {/* Data Cleanup Component - only for ADM users */}
        {user.role === 'ADM' && (
          <div className="grid gap-4 md:grid-cols-2">
            <DataCleanup />
            <DebugInfo />
          </div>
        )}
        
      {/* Header (sem logo e sem título “CSA Chamada”) */}
      <div>
        <h1 className="text-3xl font-bold text-foreground">
          Bem-vindo, {user.name}!{' '}
          <Badge className="align-middle" variant={user.role === 'ADM' ? 'default' : 'secondary'}>
            {user.role}
          </Badge>
        </h1>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {visibleStats.map((stat, index) => (
          <Card key={index}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {stat.title}
              </CardTitle>
              {stat.icon}
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <p className="text-xs text-muted-foreground">
                {stat.description}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Conteúdo específico de Professor */}
      {user.role === 'PROFESSOR' && user.turmasVinculadas && user.turmasVinculadas.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Suas Turmas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-2 md:grid-cols-2">
              {user.turmasVinculadas.map((turmaId, index) => {
                const turma = safeTurmas.find((t: any) => t.id === turmaId)
                const alunosDaTurma = safeAlunos.filter((a: any) => a.turmaId === turmaId)
                return (
                  <div key={index} className="p-3 rounded-lg bg-muted">
                    <p className="font-medium">{turma?.nome || `Turma ${turmaId}`}</p>
                    <p className="text-sm text-muted-foreground">
                      {alunosDaTurma.length} alunos
                    </p>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Analytics Preview Section */}
      {chamadasDoUsuario.length > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <TrendUp className="h-5 w-5" />
                Análise de Frequência
              </CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Visualize relatórios detalhados de presença
              </p>
            </div>
            {onPageChange && (
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => onPageChange('analytics')}
                className="flex items-center gap-2"
              >
                Ver Relatórios
                <ArrowRight className="h-4 w-4" />
              </Button>
            )}
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-3">
              <div className="p-4 rounded-lg bg-green-50 border border-green-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-green-800">Taxa Geral</p>
                    <p className="text-2xl font-bold text-green-900">{calcularTaxaPresenca()}</p>
                  </div>
                  <TrendingUp className="h-8 w-8 text-green-600" />
                </div>
              </div>
              
              <div className="p-4 rounded-lg bg-blue-50 border border-blue-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-blue-800">Chamadas</p>
                    <p className="text-2xl font-bold text-blue-900">{contarSessoesChamada()}</p>
                  </div>
                  <CheckSquare className="h-8 w-8 text-blue-600" />
                </div>
              </div>
              
              <div className="p-4 rounded-lg bg-purple-50 border border-purple-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-purple-800">Presentes</p>
                    <p className="text-2xl font-bold text-purple-900">
                      {chamadasDoUsuario.filter((chamada: any) => chamada && chamada.presente).length}
                    </p>
                  </div>
                  <Users className="h-8 w-8 text-purple-600" />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
      </div>
    </DataStateWrapper>
  )
}
