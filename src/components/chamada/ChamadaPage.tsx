import { useState, useEffect } from 'react'
import { useKV } from '@github/spark/hooks'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toast } from 'sonner'
import { CheckSquare, Clock, Users, Save, Calculator, CheckCircle, XCircle, Zap, Calendar, History, Trash2, FileSpreadsheet, SquaresFour, Edit, Trash, Shuffle } from '@phosphor-icons/react'
import { User } from '../../App'
import { calcularPontuacaoParticipacao, calcularResultadosAtividade, type RegistroPresenca } from '../../lib/participacao-automatica'
import { ExcelExporter } from '../../lib/excel-export'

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
  etapa: '1' | '2' | '3'
  diaSemana: 'Segunda' | 'Terça' | 'Quarta' | 'Quinta' | 'Sexta'
  dataInicio: string
  dataFim: string
  professorId: string
  professorNome: string
  pontosMaximos: number
  quantidadeAulas: number
}

interface ChamadaRegistro {
  id: string
  atividadeId: string
  alunoId: string
  presente: boolean
  data: string
  tipo: 'normal' | 'lote' | 'aleatoria'
  etapa: number
}

interface ResultadoParticipacao {
  id: string
  alunoId: string
  atividadeId: string
  pontos: number
  presencas: number
  dataUltimaAtualizacao: string
}

export function ChamadaPage({ user }: ChamadaPageProps) {
  const [atividades] = useKV<Atividade[]>('atividades', [])
  const [alunos] = useKV<Aluno[]>('alunos', [])
  const [turmas] = useKV<Turma[]>('turmas', [])
  const [professores] = useKV('professores', [])
  const [registros, setRegistros] = useKV<ChamadaRegistro[]>('chamadas', [])
  const [resultadosParticipacao, setResultadosParticipacao] = useKV('resultados_participacao', [])
  const [historicoAusencias, setHistoricoAusencias] = useKV<Record<string, number>>('historico_ausencias_aleatorias', {})
  
  // Estados para chamada normal
  const [atividadeSelecionada, setAtividadeSelecionada] = useState('')
  const [presencas, setPresencas] = useState<Record<string, boolean>>({})
  const [dataChamadaNormal, setDataChamadaNormal] = useState(new Date().toISOString().split('T')[0])
  const [salvando, setSalvando] = useState(false)
  
  // Estados para chamada em lote
  const [isChamadaLoteOpen, setIsChamadaLoteOpen] = useState(false)
  const [turmaSelecionadaLote, setTurmaSelecionadaLote] = useState('')
  const [etapaSelecionadaLote, setEtapaSelecionadaLote] = useState('')
  const [atividadeSelecionadaLote, setAtividadeSelecionadaLote] = useState('')
  const [dataInicioLote, setDataInicioLote] = useState(new Date().toISOString().split('T')[0])
  const [dataFimLote, setDataFimLote] = useState(new Date().toISOString().split('T')[0])
  const [presencasLote, setPresencasLote] = useState<Record<string, boolean>>({})
  
  // Estados para chamada aleatória 80%
  const [isChamadaAleatoriaOpen, setIsChamadaAleatoriaOpen] = useState(false)
  const [turmaSelecionadaAleatoria, setTurmaSelecionadaAleatoria] = useState('')
  const [etapaSelecionadaAleatoria, setEtapaSelecionadaAleatoria] = useState('')
  const [atividadeSelecionadaAleatoria, setAtividadeSelecionadaAleatoria] = useState('')
  const [dataInicioAleatoria, setDataInicioAleatoria] = useState(new Date().toISOString().split('T')[0])
  const [dataFimAleatoria, setDataFimAleatoria] = useState(new Date().toISOString().split('T')[0])
  const [tipoAleatoriaComLote, setTipoAleatoriaComLote] = useState(false) // false = apenas dia atual, true = período
  
  // Estados para visualização organizada
  const [isVisualizacaoOpen, setIsVisualizacaoOpen] = useState(false)
  const [turmaSelecionadaVis, setTurmaSelecionadaVis] = useState('')
  const [etapaSelecionadaVis, setEtapaSelecionadaVis] = useState('all')

  // Estados para histórico
  const [isHistoricoOpen, setIsHistoricoOpen] = useState(false)

  // Filtrar turmas baseado no usuário
  const turmasDisponiveis = user.role === 'ADM' 
    ? turmas 
    : turmas.filter(turma => user.turmasVinculadas?.includes(turma.id))

  // Obter atividade selecionada com informação da etapa
  const atividade = atividades.find(a => a.id === atividadeSelecionada)
  const turmaAtividade = atividade ? turmas.find(t => t.id === atividade.turmaId) : null

  // Obter alunos da atividade selecionada
  const alunosAtividade = atividade 
    ? alunos.filter(a => a.turmaId === atividade.turmaId)
    : []

  // Verificar se todos os pontos foram atribuídos
  const verificarPontosCompletos = (atividadeId: string, etapa: number) => {
    const registrosAtividade = registros.filter(r => r.atividadeId === atividadeId)
    const alunosEtapa = alunos.filter(a => {
      const turmaAluno = turmas.find(t => t.id === a.turmaId)
      return turmaAluno?.etapa === etapa
    })
    
    return alunosEtapa.every(aluno => 
      registrosAtividade.some(r => r.alunoId === aluno.id)
    )
  }

  // Função para salvar chamada normal com verificação rigorosa
  const salvarChamadaNormal = async () => {
    if (!atividadeSelecionada) {
      toast.error('Selecione uma atividade')
      return
    }

    if (alunosAtividade.length === 0) {
      toast.error('Nenhum aluno encontrado para esta atividade')
      return
    }

    setSalvando(true)
    
    try {
      if (!atividade) {
        throw new Error('Atividade não encontrada')
      }

      // Verificar se já existe chamada para esta atividade e data
      const chamadaExistente = registros.find(r => 
        r.atividadeId === atividadeSelecionada && 
        r.data === dataChamadaNormal && 
        r.tipo === 'normal'
      )

      if (chamadaExistente) {
        toast.error('Já existe uma chamada registrada para esta atividade e data')
        return
      }

      // Criar novos registros
      const timestamp = Date.now()
      const novosRegistros: ChamadaRegistro[] = alunosAtividade.map((aluno, index) => ({
        id: `chamada-${timestamp}-${index}-${Math.random().toString(36).substring(2, 9)}`,
        atividadeId: atividadeSelecionada,
        alunoId: aluno.id,
        presente: presencas[aluno.id] || false,
        data: dataChamadaNormal,
        tipo: 'normal' as const,
        etapa: parseInt(atividade.etapa)
      }))

      console.log('🔄 SALVANDO CHAMADA NORMAL:', {
        atividade: atividade.nome,
        data: dataChamadaNormal,
        totalAlunos: alunosAtividade.length,
        presentes: novosRegistros.filter(r => r.presente).length
      })

      // Atualizar dados usando functional update para evitar stale closure
      setRegistros(registrosAtuais => {
        const novosRegistrosTodos = [...registrosAtuais, ...novosRegistros]
        
        // Salvar diretamente no KV também
        setTimeout(async () => {
          await spark.kv.set('chamadas', novosRegistrosTodos)
          console.log('✅ Dados salvos no KV:', novosRegistrosTodos.length)
        }, 100)
        
        return novosRegistrosTodos
      })

      // Para atividades de participação, calcular pontos
      if (atividade.tipo === 'Participação') {
        const pontosPorPresenca = atividade.pontosMaximos / atividade.quantidadeAulas
        
        setResultadosParticipacao(resultadosAtuais => {
          const novosResultados = [...resultadosAtuais]
          
          novosRegistros.forEach(registro => {
            if (registro.presente) {
              const existeIndex = novosResultados.findIndex(r => 
                r.alunoId === registro.alunoId && r.atividadeId === registro.atividadeId
              )
              
              if (existeIndex >= 0) {
                novosResultados[existeIndex].pontos += pontosPorPresenca
                novosResultados[existeIndex].presencas += 1
                novosResultados[existeIndex].dataUltimaAtualizacao = new Date().toISOString()
              } else {
                novosResultados.push({
                  id: `resultado-${registro.alunoId}-${registro.atividadeId}-${timestamp}`,
                  alunoId: registro.alunoId,
                  atividadeId: registro.atividadeId,
                  pontos: pontosPorPresenca,
                  presencas: 1,
                  dataUltimaAtualizacao: new Date().toISOString()
                })
              }
            }
          })
          
          // Salvar resultados no KV
          setTimeout(async () => {
            await spark.kv.set('resultados_participacao', novosResultados)
          }, 200)
          
          return novosResultados
        })
      }

      const totalPresencas = novosRegistros.filter(r => r.presente).length
      
      toast.success(`✅ Chamada salva! ${totalPresencas}/${alunosAtividade.length} presentes`)
      
      // Limpar formulário
      setPresencas({})
      
    } catch (error) {
      console.error('❌ ERRO AO SALVAR CHAMADA:', error)
      toast.error(`Erro ao salvar: ${error instanceof Error ? error.message : 'Erro desconhecido'}`)
    } finally {
      setSalvando(false)
    }
  }

  // Função para gerar datas do período
  const gerarDatasPeríodo = (dataInicio: string, dataFim: string): string[] => {
    const datas: string[] = []
    const inicio = new Date(dataInicio)
    const fim = new Date(dataFim)
    
    for (let data = new Date(inicio); data <= fim; data.setDate(data.getDate() + 1)) {
      datas.push(data.toISOString().split('T')[0])
    }
    
    return datas
  }

  // Função para chamada em lote
  const executarChamadaLote = async () => {
    if (!turmaSelecionadaLote || !etapaSelecionadaLote || !atividadeSelecionadaLote) {
      toast.error(
        'Preencha todos os campos obrigatórios',
        {
          icon: <XCircle className="h-4 w-4" />
        }
      )
      return
    }

    try {
      const atividade = atividades.find(a => 
        a.id === atividadeSelecionadaLote && 
        a.turmaId === turmaSelecionadaLote && 
        a.etapa.toString() === etapaSelecionadaLote
      )

      if (!atividade) {
        toast.error(
          'Atividade não encontrada para a etapa selecionada',
          {
            icon: <XCircle className="h-4 w-4" />
          }
        )
        return
      }

      const alunosDaTurma = alunos.filter(a => a.turmaId === turmaSelecionadaLote)
      
      if (alunosDaTurma.length === 0) {
        toast.error(
          'Nenhum aluno encontrado para esta turma',
          {
            icon: <XCircle className="h-4 w-4" />
          }
        )
        return
      }

  // Função para chamada em lote simplificada
  const executarChamadaLote = async () => {
    if (!turmaSelecionadaLote || !etapaSelecionadaLote || !atividadeSelecionadaLote) {
      toast.error('Preencha todos os campos obrigatórios')
      return
    }

    try {
      const atividade = atividades.find(a => 
        a.id === atividadeSelecionadaLote && 
        a.turmaId === turmaSelecionadaLote && 
        a.etapa.toString() === etapaSelecionadaLote
      )

      if (!atividade) {
        toast.error('Atividade não encontrada para a etapa selecionada')
        return
      }

      const alunosDaTurma = alunos.filter(a => a.turmaId === turmaSelecionadaLote)
      
      if (alunosDaTurma.length === 0) {
        toast.error('Nenhum aluno encontrado para esta turma')
        return
      }

      const datasPeríodo = gerarDatasPeríodo(dataInicioLote, dataFimLote)
      const timestamp = Date.now()
      const novosRegistros: ChamadaRegistro[] = []

      // Criar registros para cada data no período
      datasPeríodo.forEach((data, dataIndex) => {
        alunosDaTurma.forEach((aluno, alunoIndex) => {
          const presente = presencasLote[aluno.id] || false
          novosRegistros.push({
            id: `lote-${timestamp}-${dataIndex}-${alunoIndex}-${Math.random().toString(36).substring(2, 9)}`,
            atividadeId: atividade.id,
            alunoId: aluno.id,
            presente,
            data,
            tipo: 'lote',
            etapa: parseInt(atividade.etapa)
          })
        })
      })

      console.log('🔄 EXECUTANDO CHAMADA EM LOTE:', {
        atividade: atividade.nome,
        periodo: `${dataInicioLote} até ${dataFimLote}`,
        totalRegistros: novosRegistros.length,
        diasPeriodo: datasPeríodo.length,
        alunos: alunosDaTurma.length
      })

      // Atualizar registros
      setRegistros(registrosAtuais => {
        const registrosAtualizados = [...registrosAtuais, ...novosRegistros]
        
        // Salvar no KV
        setTimeout(async () => {
          await spark.kv.set('chamadas', registrosAtualizados)
        }, 100)
        
        return registrosAtualizados
      })

      // Calcular pontuação para atividades de participação
      if (atividade.tipo === 'Participação') {
        const pontosPorPresenca = atividade.pontosMaximos / atividade.quantidadeAulas
        
        setResultadosParticipacao(resultadosAtuais => {
          const novosResultados = [...resultadosAtuais]
          
          novosRegistros.forEach(registro => {
            if (registro.presente) {
              const existeIndex = novosResultados.findIndex(r => 
                r.alunoId === registro.alunoId && r.atividadeId === registro.atividadeId
              )
              
              if (existeIndex >= 0) {
                novosResultados[existeIndex].pontos += pontosPorPresenca
                novosResultados[existeIndex].presencas += 1
                novosResultados[existeIndex].dataUltimaAtualizacao = new Date().toISOString()
              } else {
                novosResultados.push({
                  id: `resultado-lote-${registro.alunoId}-${registro.atividadeId}-${timestamp}`,
                  alunoId: registro.alunoId,
                  atividadeId: registro.atividadeId,
                  pontos: pontosPorPresenca,
                  presencas: 1,
                  dataUltimaAtualizacao: new Date().toISOString()
                })
              }
            }
          })
          
          // Salvar resultados no KV
          setTimeout(async () => {
            await spark.kv.set('resultados_participacao', novosResultados)
          }, 200)
          
          return novosResultados
        })
      }

      const totalPresencas = novosRegistros.filter(r => r.presente).length

      toast.success(`✅ Chamada em lote criada! ${datasPeríodo.length} dias, ${alunosDaTurma.length} alunos - ${totalPresencas}/${novosRegistros.length} presenças`)
      
      // Limpar formulário
      setIsChamadaLoteOpen(false)
      setPresencasLote({})
      setTurmaSelecionadaLote('')
      setEtapaSelecionadaLote('')
      setAtividadeSelecionadaLote('')
      
    } catch (error) {
      console.error('❌ ERRO AO EXECUTAR CHAMADA EM LOTE:', error)
      toast.error(`Erro ao executar chamada em lote: ${error instanceof Error ? error.message : 'Erro desconhecido'}`)
    }
  }

  // Função para chamada aleatória 80%
  const executarChamadaAleatoria = async () => {
    if (!turmaSelecionadaAleatoria || !etapaSelecionadaAleatoria || !atividadeSelecionadaAleatoria) {
      toast.error(
        'Preencha todos os campos',
        {
          icon: <XCircle className="h-4 w-4" />
        }
      )
      return
    }

    try {
      const atividade = atividades.find(a => 
        a.id === atividadeSelecionadaAleatoria && 
        a.turmaId === turmaSelecionadaAleatoria && 
        a.etapa.toString() === etapaSelecionadaAleatoria
      )

      if (!atividade) {
        toast.error(
          'Atividade não encontrada para a etapa selecionada',
          {
            icon: <XCircle className="h-4 w-4" />
          }
        )
        return
      }

      const alunosDaTurma = alunos.filter(a => a.turmaId === turmaSelecionadaAleatoria)
      
      if (alunosDaTurma.length === 0) {
        toast.error(
          'Nenhum aluno encontrado para esta turma',
          {
            icon: <XCircle className="h-4 w-4" />
          }
        )
        return
      }
      
      // Filtrar alunos que não foram chamados recentemente (para evitar repetição excessiva)
      const alunosDisponiveis = alunosDaTurma.filter(aluno => {
        const ausenciasRecentes = historicoAusencias[aluno.id] || 0
        return ausenciasRecentes < 3 // Limite de 3 ausências aleatórias
      })

      if (alunosDisponiveis.length === 0) {
        toast.error(
          'Todos os alunos já foram chamados várias vezes',
          {
            icon: <XCircle className="h-4 w-4" />
          }
        )
        return
      }

      // Selecionar 80% dos alunos aleatoriamente
      const quantidadeAlunos = Math.ceil(alunosDisponiveis.length * 0.8)
      const timestamp = Date.now()
      const novosRegistros: ChamadaRegistro[] = []
      
      if (tipoAleatoriaComLote) {
        // Modo período - criar para várias datas
        const datasPeríodo = gerarDatasPeríodo(dataInicioAleatoria, dataFimAleatoria)
        
        datasPeríodo.forEach((data, dataIndex) => {
          // Para cada data, selecionar 80% aleatório novamente
          const alunosParaData = [...alunosDisponiveis]
            .sort(() => Math.random() - 0.5)
            .slice(0, quantidadeAlunos)
            
          // Todos os alunos da turma recebem registro (presentes e ausentes)
          alunosDaTurma.forEach((aluno, alunoIndex) => {
            const presente = !alunosParaData.includes(aluno) // Ausente se foi selecionado para ausência aleatória
            novosRegistros.push({
              id: `aleatoria-${timestamp}-${dataIndex}-${alunoIndex}-${Math.random().toString(36).substring(2, 15)}`,
              atividadeId: atividade.id,
              alunoId: aluno.id,
              presente,
              data,
              tipo: 'aleatoria',
              etapa: parseInt(atividade.etapa)
            })
          })
        })
        
        // Atualizar histórico de ausências apenas para os selecionados para ausência
        const novoHistorico = { ...historicoAusencias }
        datasPeríodo.forEach(data => {
          const alunosAusentesNaData = [...alunosDisponiveis]
            .sort(() => Math.random() - 0.5)
            .slice(0, quantidadeAlunos)
          
          alunosAusentesNaData.forEach(aluno => {
            novoHistorico[aluno.id] = (novoHistorico[aluno.id] || 0) + 1
          })
        })
        setHistoricoAusencias(novoHistorico)
        
        console.log('🔄 EXECUTANDO CHAMADA ALEATÓRIA (PERÍODO):', {
          atividade: atividade.nome,
          periodo: `${dataInicioAleatoria} até ${dataFimAleatoria}`,
          totalRegistros: novosRegistros.length,
          diasPeriodo: datasPeríodo.length,
          alunos: alunosDaTurma.length,
          presentes: novosRegistros.filter(r => r.presente).length
        })
        
  // Função para chamada aleatória 80% simplificada
  const executarChamadaAleatoria = async () => {
    if (!turmaSelecionadaAleatoria || !etapaSelecionadaAleatoria || !atividadeSelecionadaAleatoria) {
      toast.error('Preencha todos os campos')
      return
    }

    try {
      const atividade = atividades.find(a => 
        a.id === atividadeSelecionadaAleatoria && 
        a.turmaId === turmaSelecionadaAleatoria && 
        a.etapa.toString() === etapaSelecionadaAleatoria
      )

      if (!atividade) {
        toast.error('Atividade não encontrada para a etapa selecionada')
        return
      }

      const alunosDaTurma = alunos.filter(a => a.turmaId === turmaSelecionadaAleatoria)
      
      if (alunosDaTurma.length === 0) {
        toast.error('Nenhum aluno encontrado para esta turma')
        return
      }

      const timestamp = Date.now()
      const novosRegistros: ChamadaRegistro[] = []

      // Calcular 20% de ausências aleatórias
      const quantidadeAusencias = Math.ceil(alunosDaTurma.length * 0.2)

      if (tipoAleatoriaComLote) {
        // Modo período
        const datasPeríodo = gerarDatasPeríodo(dataInicioAleatoria, dataFimAleatoria)
        
        datasPeríodo.forEach((data, dataIndex) => {
          // Selecionar alunos para ausência de forma aleatória
          const alunosDisponiveis = alunosDaTurma.filter(aluno => {
            const historicoAluno = historicoAusencias[aluno.id] || 0
            return historicoAluno < 5 // Limite de ausências por aluno
          })
          
          const alunosSelecionadosAusencia = [...alunosDisponiveis]
            .sort(() => Math.random() - 0.5)
            .slice(0, Math.min(quantidadeAusencias, alunosDisponiveis.length))
          
          alunosDaTurma.forEach((aluno, index) => {
            const presente = !alunosSelecionadosAusencia.includes(aluno)
            novosRegistros.push({
              id: `aleatoria-${timestamp}-${dataIndex}-${index}-${Math.random().toString(36).substring(2, 9)}`,
              atividadeId: atividade.id,
              alunoId: aluno.id,
              presente,
              data,
              tipo: 'aleatoria',
              etapa: parseInt(atividade.etapa)
            })
          })
        })
      } else {
        // Modo dia único
        const alunosDisponiveis = alunosDaTurma.filter(aluno => {
          const historicoAluno = historicoAusencias[aluno.id] || 0
          return historicoAluno < 5
        })
        
        const alunosSelecionadosAusencia = [...alunosDisponiveis]
          .sort(() => Math.random() - 0.5)
          .slice(0, Math.min(quantidadeAusencias, alunosDisponiveis.length))
        
        alunosDaTurma.forEach((aluno, index) => {
          const presente = !alunosSelecionadosAusencia.includes(aluno)
          novosRegistros.push({
            id: `aleatoria-${timestamp}-0-${index}-${Math.random().toString(36).substring(2, 9)}`,
            atividadeId: atividade.id,
            alunoId: aluno.id,
            presente,
            data: dataInicioAleatoria,
            tipo: 'aleatoria',
            etapa: parseInt(atividade.etapa)
          })
        })

        // Atualizar histórico de ausências
        const novoHistorico = { ...historicoAusencias }
        alunosSelecionadosAusencia.forEach(aluno => {
          novoHistorico[aluno.id] = (novoHistorico[aluno.id] || 0) + 1
        })
        setHistoricoAusencias(novoHistorico)
      }

      console.log('🔄 EXECUTANDO CHAMADA ALEATÓRIA:', {
        atividade: atividade.nome,
        tipo: tipoAleatoriaComLote ? 'período' : 'dia único',
        totalRegistros: novosRegistros.length,
        presentes: novosRegistros.filter(r => r.presente).length,
        ausentes: novosRegistros.filter(r => !r.presente).length
      })

      // Atualizar registros
      setRegistros(registrosAtuais => {
        const registrosAtualizados = [...registrosAtuais, ...novosRegistros]
        
        // Salvar no KV
        setTimeout(async () => {
          await spark.kv.set('chamadas', registrosAtualizados)
        }, 100)
        
        return registrosAtualizados
      })

      // Calcular pontuação para atividades de participação
      if (atividade.tipo === 'Participação') {
        const pontosPorPresenca = atividade.pontosMaximos / atividade.quantidadeAulas
        
        setResultadosParticipacao(resultadosAtuais => {
          const novosResultados = [...resultadosAtuais]
          
          novosRegistros.forEach(registro => {
            if (registro.presente) {
              const existeIndex = novosResultados.findIndex(r => 
                r.alunoId === registro.alunoId && r.atividadeId === registro.atividadeId
              )
              
              if (existeIndex >= 0) {
                novosResultados[existeIndex].pontos += pontosPorPresenca
                novosResultados[existeIndex].presencas += 1
                novosResultados[existeIndex].dataUltimaAtualizacao = new Date().toISOString()
              } else {
                novosResultados.push({
                  id: `resultado-aleatoria-${registro.alunoId}-${registro.atividadeId}-${timestamp}`,
                  alunoId: registro.alunoId,
                  atividadeId: registro.atividadeId,
                  pontos: pontosPorPresenca,
                  presencas: 1,
                  dataUltimaAtualizacao: new Date().toISOString()
                })
              }
            }
          })
          
          // Salvar resultados no KV
          setTimeout(async () => {
            await spark.kv.set('resultados_participacao', novosResultados)
          }, 200)
          
          return novosResultados
        })
      }

      const totalPresencas = novosRegistros.filter(r => r.presente).length
      const totalAusencias = novosRegistros.filter(r => !r.presente).length
      
      if (tipoAleatoriaComLote) {
        const datasPeríodo = gerarDatasPeríodo(dataInicioAleatoria, dataFimAleatoria)
        toast.success(`✅ Chamada aleatória 80% criada para ${datasPeríodo.length} dias! ${totalPresencas} presenças, ${totalAusencias} ausências`)
      } else {
        toast.success(`✅ Chamada aleatória criada! ${totalPresencas} presenças, ${totalAusencias} ausências aleatórias`)
      }

      // Limpar formulário
      setIsChamadaAleatoriaOpen(false)
      setTurmaSelecionadaAleatoria('')
      setEtapaSelecionadaAleatoria('')
      setAtividadeSelecionadaAleatoria('')
      
    } catch (error) {
      console.error('❌ ERRO AO EXECUTAR CHAMADA ALEATÓRIA:', error)
      toast.error(`Erro ao executar chamada aleatória: ${error instanceof Error ? error.message : 'Erro desconhecido'}`)
    }
  }

  // Função para deletar registro simplificada
  const deletarRegistro = async (registroId: string) => {
    try {
      setRegistros(registrosAtuais => {
        const dadosAtualizados = registrosAtuais.filter(r => r.id !== registroId)
        
        // Salvar no KV
        setTimeout(async () => {
          await spark.kv.set('chamadas', dadosAtualizados)
          console.log('✅ Registro deletado e salvo:', { registroId, registrosRestantes: dadosAtualizados.length })
        }, 100)
        
        return dadosAtualizados
      })
      
      toast.success('Registro deletado com sucesso')
    } catch (error) {
      console.error('Erro ao deletar registro:', error)
      toast.error('Erro ao deletar registro')
    }
  }

  // Função para editar presença simplificada
  const editarPresenca = async (registroId: string, presente: boolean) => {
    try {
      setRegistros(registrosAtuais => {
        const dadosAtualizados = registrosAtuais.map(r => 
          r.id === registroId ? { ...r, presente } : r
        )
        
        // Salvar no KV
        setTimeout(async () => {
          await spark.kv.set('chamadas', dadosAtualizados)
          console.log('✅ Presença editada e salva:', { registroId, presente })
        }, 100)
        
        return dadosAtualizados
      })
      
      toast.success('Presença atualizada com sucesso')
    } catch (error) {
      console.error('Erro ao editar presença:', error)
      toast.error('Erro ao editar presença')
    }
  }

  // Obter registros para visualização organizada
  const registrosVisualizacao = registros.filter(r => {
    if (!turmaSelecionadaVis) return false
    
    const aluno = alunos.find(a => a.id === r.alunoId)
    const atividade = atividades.find(a => a.id === r.atividadeId)
    
    return aluno?.turmaId === turmaSelecionadaVis &&
           (!etapaSelecionadaVis || etapaSelecionadaVis === 'all' || atividade?.etapa.toString() === etapaSelecionadaVis)
  })

  // Agrupar por aluno
  const alunosComRegistros = alunos
    .filter(a => a.turmaId === turmaSelecionadaVis)
    .map(aluno => ({
      ...aluno,
      registros: registrosVisualizacao.filter(r => r.alunoId === aluno.id)
    }))

  return (
    <div className="space-y-6">
      {/* Header Section with Professional Layout */}
      <div className="bg-gradient-to-r from-primary/5 to-accent/5 border rounded-lg p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground flex items-center gap-3">
              <CheckSquare className="h-8 w-8 text-primary" />
              Lançamento de Chamada
            </h1>
            <p className="text-muted-foreground mt-2">
              Registre a presença dos alunos nas atividades de forma profissional e organizada
            </p>
          </div>

          {/* Action Buttons with Better Spacing */}
          <div className="flex flex-wrap gap-3">
            {/* Batch Attendance Dialog */}
            <Dialog open={isChamadaLoteOpen} onOpenChange={setIsChamadaLoteOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="flex items-center gap-2 px-4 py-2">
                  <SquaresFour className="h-4 w-4" />
                  Chamada em Lote
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <SquaresFour className="h-5 w-5" />
                    Chamada em Lote por Período
                  </DialogTitle>
                </DialogHeader>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Turma</Label>
                    <Select value={turmaSelecionadaLote} onValueChange={setTurmaSelecionadaLote}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione a turma" />
                      </SelectTrigger>
                      <SelectContent>
                        {turmasDisponiveis.map(turma => (
                          <SelectItem key={turma.id} value={turma.id || `turma-${turma.nome}`}>
                            {turma.nome} (Etapa {turma.etapa})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <Label>Etapa</Label>
                    <Select value={etapaSelecionadaLote} onValueChange={setEtapaSelecionadaLote}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione a etapa" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">Etapa 1</SelectItem>
                        <SelectItem value="2">Etapa 2</SelectItem>
                        <SelectItem value="3">Etapa 3</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <Label>Atividade</Label>
                  <Select value={atividadeSelecionadaLote} onValueChange={setAtividadeSelecionadaLote}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione a atividade" />
                    </SelectTrigger>
                    <SelectContent>
                      {atividades
                        .filter(a => 
                          a.turmaId === turmaSelecionadaLote && 
                          a.etapa.toString() === etapaSelecionadaLote
                        )
                        .map(atividade => (
                          <SelectItem key={atividade.id} value={atividade.id || `atividade-${atividade.nome}`}>
                            {atividade.nome} - Etapa {atividade.etapa} ({atividade.pontosMaximos} pts)
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Data Início</Label>
                    <Input 
                      type="date" 
                      value={dataInicioLote}
                      onChange={(e) => setDataInicioLote(e.target.value)}
                    />
                  </div>
                  
                  <div>
                    <Label>Data Fim</Label>
                    <Input 
                      type="date" 
                      value={dataFimLote}
                      onChange={(e) => setDataFimLote(e.target.value)}
                    />
                  </div>
                </div>

                {turmaSelecionadaLote && atividadeSelecionadaLote && (
                  <div className="space-y-4">
                    <div className="border-t pt-4">
                      <h4 className="font-medium mb-3">Configurar Presença dos Alunos</h4>
                      <div className="flex gap-2 mb-3">
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => {
                            const novasPresencas: Record<string, boolean> = {}
                            alunos
                              .filter(a => a.turmaId === turmaSelecionadaLote)
                              .forEach(aluno => {
                                novasPresencas[aluno.id] = true
                              })
                            setPresencasLote(novasPresencas)
                          }}
                          className="flex items-center gap-1"
                        >
                          <CheckCircle className="h-3 w-3" />
                          Todos Presentes
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => {
                            const novasPresencas: Record<string, boolean> = {}
                            alunos
                              .filter(a => a.turmaId === turmaSelecionadaLote)
                              .forEach(aluno => {
                                novasPresencas[aluno.id] = false
                              })
                            setPresencasLote(novasPresencas)
                          }}
                          className="flex items-center gap-1"
                        >
                          <XCircle className="h-3 w-3" />
                          Todos Ausentes
                        </Button>
                      </div>
                      
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-2 max-h-40 overflow-y-auto">
                        {alunos
                          .filter(a => a.turmaId === turmaSelecionadaLote)
                          .map(aluno => (
                            <div key={aluno.id} className="flex items-center space-x-2">
                              <Checkbox 
                                id={`lote-${aluno.id}`}
                                checked={presencasLote[aluno.id] || false}
                                onCheckedChange={(checked) => {
                                  setPresencasLote(prev => ({
                                    ...prev,
                                    [aluno.id]: checked as boolean
                                  }))
                                }}
                              />
                              <Label htmlFor={`lote-${aluno.id}`} className="text-sm">
                                {aluno.nome}
                              </Label>
                            </div>
                          ))}
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setIsChamadaLoteOpen(false)}>
                    Cancelar
                  </Button>
                  <Button 
                    onClick={executarChamadaLote}
                    disabled={!turmaSelecionadaLote || !etapaSelecionadaLote || !atividadeSelecionadaLote}
                  >
                    Criar Chamada em Lote
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          {/* Random 80% Attendance Dialog */}
          <Dialog open={isChamadaAleatoriaOpen} onOpenChange={setIsChamadaAleatoriaOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="flex items-center gap-2 px-4 py-2">
                <Shuffle className="h-4 w-4" />
                Chamada 80% Aleatória
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Shuffle className="h-5 w-5" />
                  Chamada 80% Aleatória
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Turma</Label>
                    <Select value={turmaSelecionadaAleatoria} onValueChange={setTurmaSelecionadaAleatoria}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione a turma" />
                      </SelectTrigger>
                      <SelectContent>
                        {turmasDisponiveis.map(turma => (
                          <SelectItem key={turma.id} value={turma.id || `turma-${turma.nome}`}>
                            {turma.nome} (Etapa {turma.etapa})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <Label>Etapa</Label>
                    <Select value={etapaSelecionadaAleatoria} onValueChange={setEtapaSelecionadaAleatoria}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione a etapa" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">Etapa 1</SelectItem>
                        <SelectItem value="2">Etapa 2</SelectItem>
                        <SelectItem value="3">Etapa 3</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <Label>Atividade</Label>
                  <Select value={atividadeSelecionadaAleatoria} onValueChange={setAtividadeSelecionadaAleatoria}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione a atividade" />
                    </SelectTrigger>
                    <SelectContent>
                      {atividades
                        .filter(a => 
                          a.turmaId === turmaSelecionadaAleatoria && 
                          a.etapa.toString() === etapaSelecionadaAleatoria
                        )
                        .map(atividade => (
                          <SelectItem key={atividade.id} value={atividade.id || `atividade-${atividade.nome}`}>
                            {atividade.nome} - Etapa {atividade.etapa} ({atividade.pontosMaximos} pts)
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-3">
                  <Label>Tipo de Chamada</Label>
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center space-x-2">
                      <Checkbox 
                        id="tipo-dia"
                        checked={!tipoAleatoriaComLote}
                        onCheckedChange={() => setTipoAleatoriaComLote(false)}
                      />
                      <Label htmlFor="tipo-dia">Chamada do dia</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox 
                        id="tipo-periodo"
                        checked={tipoAleatoriaComLote}
                        onCheckedChange={() => setTipoAleatoriaComLote(true)}
                      />
                      <Label htmlFor="tipo-periodo">Chamada para período</Label>
                    </div>
                  </div>
                </div>

                {!tipoAleatoriaComLote ? (
                  <div>
                    <Label>Data da Chamada</Label>
                    <Input 
                      type="date" 
                      value={dataInicioAleatoria}
                      onChange={(e) => setDataInicioAleatoria(e.target.value)}
                    />
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Data Início</Label>
                      <Input 
                        type="date" 
                        value={dataInicioAleatoria}
                        onChange={(e) => setDataInicioAleatoria(e.target.value)}
                      />
                    </div>
                    
                    <div>
                      <Label>Data Fim</Label>
                      <Input 
                        type="date" 
                        value={dataFimAleatoria}
                        onChange={(e) => setDataFimAleatoria(e.target.value)}
                      />
                    </div>
                  </div>
                )}

                <div className="bg-blue-50 p-3 rounded border">
                  <p className="text-sm text-blue-700">
                    <strong>ℹ️ Chamada 80% Aleatória:</strong><br/>
                    {!tipoAleatoriaComLote 
                      ? "Será selecionado aleatoriamente 80% dos alunos para marcação de ausência no dia escolhido."
                      : "Será criada uma seleção aleatória de 80% dos alunos para cada dia do período escolhido."
                    }
                  </p>
                </div>

                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setIsChamadaAleatoriaOpen(false)}>
                    Cancelar
                  </Button>
                  <Button 
                    onClick={executarChamadaAleatoria}
                    disabled={!turmaSelecionadaAleatoria || !etapaSelecionadaAleatoria || !atividadeSelecionadaAleatoria}
                  >
                    Executar Chamada Aleatória
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          {/* View Attendance Records Dialog */}
          <Dialog open={isVisualizacaoOpen} onOpenChange={setIsVisualizacaoOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="flex items-center gap-2 px-4 py-2">
                <Users className="h-4 w-4" />
                Ver Chamadas
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-6xl">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Visualização Organizada de Chamadas
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Turma</Label>
                    <Select value={turmaSelecionadaVis} onValueChange={setTurmaSelecionadaVis}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione a turma" />
                      </SelectTrigger>
                      <SelectContent>
                        {turmasDisponiveis.map(turma => (
                          <SelectItem key={turma.id} value={turma.id || `turma-${turma.nome}`}>
                            {turma.nome} (Etapa {turma.etapa})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <Label>Etapa (Opcional)</Label>
                    <Select value={etapaSelecionadaVis} onValueChange={setEtapaSelecionadaVis}>
                      <SelectTrigger>
                        <SelectValue placeholder="Todas as etapas" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todas as etapas</SelectItem>
                        <SelectItem value="1">Etapa 1</SelectItem>
                        <SelectItem value="2">Etapa 2</SelectItem>
                        <SelectItem value="3">Etapa 3</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {turmaSelecionadaVis && alunosComRegistros.length > 0 && (
                  <div className="space-y-4 max-h-96 overflow-y-auto">
                    {alunosComRegistros.map(aluno => (
                      <Card key={aluno.id}>
                        <CardHeader>
                          <CardTitle className="text-lg">{aluno.nome}</CardTitle>
                        </CardHeader>
                        <CardContent>
                          {aluno.registros.length === 0 ? (
                            <p className="text-muted-foreground">Nenhuma chamada registrada</p>
                          ) : (
                            <div className="space-y-2">
                              {aluno.registros.map(registro => {
                                const atividade = atividades.find(a => a.id === registro.atividadeId)
                                return (
                                  <div key={registro.id} className="flex items-center justify-between p-2 border rounded">
                                    <div className="flex items-center gap-2">
                                      <Badge variant={registro.presente ? "default" : "destructive"}>
                                        {registro.presente ? <CheckCircle className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                                      </Badge>
                                      <span className="text-sm">
                                        {atividade?.nome} - Etapa {registro.etapa}
                                      </span>
                                      <Badge variant="outline">{registro.tipo}</Badge>
                                      <span className="text-xs text-muted-foreground">{registro.data}</span>
                                    </div>
                                    <div className="flex gap-1">
                                      <Button 
                                        size="sm" 
                                        variant="outline"
                                        onClick={() => editarPresenca(registro.id, !registro.presente)}
                                      >
                                        <Edit className="h-3 w-3" />
                                      </Button>
                                      <Button 
                                        size="sm" 
                                        variant="destructive"
                                        onClick={() => deletarRegistro(registro.id)}
                                      >
                                        <Trash className="h-3 w-3" />
                                      </Button>
                                    </div>
                                  </div>
                                )
                              })}
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            </DialogContent>
          </Dialog>

          {/* History Dialog */}
          <Dialog open={isHistoricoOpen} onOpenChange={setIsHistoricoOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="flex items-center gap-2 px-4 py-2">
                <History className="h-4 w-4" />
                Histórico
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <History className="h-5 w-5" />
                  Histórico de Chamadas
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4 max-h-96 overflow-y-auto">
                {registros.length === 0 ? (
                  <p className="text-muted-foreground text-center py-8">Nenhuma chamada registrada</p>
                ) : (
                  registros
                    .sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime())
                    .map(registro => {
                      const aluno = alunos.find(a => a.id === registro.alunoId)
                      const atividade = atividades.find(a => a.id === registro.atividadeId)
                      const turma = turmas.find(t => t.id === aluno?.turmaId)
                      
                      return (
                        <div key={registro.id} className="flex items-center justify-between p-3 border rounded">
                          <div className="flex items-center gap-3">
                            <Badge variant={registro.presente ? "default" : "destructive"}>
                              {registro.presente ? <CheckCircle className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                            </Badge>
                            <div>
                              <p className="font-medium">{aluno?.nome}</p>
                              <p className="text-sm text-muted-foreground">
                                {turma?.nome} • {atividade?.nome} • Etapa {registro.etapa}
                              </p>
                            </div>
                            <Badge variant="outline">{registro.tipo}</Badge>
                            <span className="text-sm text-muted-foreground">{registro.data}</span>
                          </div>
                          <div className="flex gap-1">
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => editarPresenca(registro.id, !registro.presente)}
                            >
                              <Edit className="h-3 w-3" />
                            </Button>
                            <Button 
                              size="sm" 
                              variant="destructive"
                              onClick={() => deletarRegistro(registro.id)}
                            >
                              <Trash className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      )
                    })
                )}
              </div>
            </DialogContent>
          </Dialog>

          {/* Verification Button */}
          <Button 
            variant="outline" 
            onClick={verificarSalvamento}
            disabled={statusVerificacao === 'verificando'}
            className="flex items-center gap-2 px-4 py-2"
          >
            {statusVerificacao === 'verificando' ? (
              <Clock className="h-4 w-4 animate-spin" />
            ) : statusVerificacao === 'sucesso' ? (
              <CheckCircle className="h-4 w-4 text-green-600" />
            ) : statusVerificacao === 'erro' ? (
              <XCircle className="h-4 w-4 text-red-600" />
            ) : (
              <CheckSquare className="h-4 w-4" />
            )}
            Verificar Dados
          </Button>
        </div>
      </div>

      {/* Statistics Section with Professional Cards and Status */}
      <div className="space-y-4">
        {/* Status Bar */}
        <div className="flex items-center justify-between p-4 bg-muted/30 rounded-lg border">
          <div className="flex items-center gap-3">
            <div className={`h-3 w-3 rounded-full ${
              statusVerificacao === 'sucesso' ? 'bg-green-500' :
              statusVerificacao === 'erro' ? 'bg-red-500' :
              statusVerificacao === 'verificando' ? 'bg-yellow-500 animate-pulse' :
              'bg-gray-300'
            }`} />
            <span className="text-sm font-medium">
              {statusVerificacao === 'sucesso' ? 'Dados sincronizados' :
               statusVerificacao === 'erro' ? 'Erro na sincronização' :
               statusVerificacao === 'verificando' ? 'Verificando...' :
               'Status não verificado'}
            </span>
            {ultimoSalvamento && (
              <span className="text-xs text-muted-foreground">
                Último salvamento: {new Date(ultimoSalvamento).toLocaleTimeString()}
              </span>
            )}
          </div>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border-l-4 border-l-blue-500">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Registros</p>
                <p className="text-2xl font-bold text-blue-600">{registros.length}</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-blue-100 flex items-center justify-center">
                <CheckSquare className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-green-500">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Presenças</p>
                <p className="text-2xl font-bold text-green-600">{registros.filter(r => r.presente).length}</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-green-100 flex items-center justify-center">
                <CheckCircle className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-red-500">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Ausências</p>
                <p className="text-2xl font-bold text-red-600">{registros.filter(r => !r.presente).length}</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-red-100 flex items-center justify-center">
                <XCircle className="h-6 w-6 text-red-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-purple-500">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Resultados</p>
                <p className="text-2xl font-bold text-purple-600">{resultadosParticipacao.length}</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-purple-100 flex items-center justify-center">
                <Calculator className="h-6 w-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Form Section with Professional Styling */}
      <Card className="shadow-lg border-0 bg-gradient-to-br from-card to-card/50">
        <CardHeader className="bg-gradient-to-r from-primary/10 to-accent/10 border-b">
          <CardTitle className="flex items-center gap-3 text-xl">
            <div className="h-10 w-10 rounded-lg bg-primary/20 flex items-center justify-center">
              <CheckSquare className="h-5 w-5 text-primary" />
            </div>
            Lançar Chamada Manual
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6 space-y-6">
          {/* Form Fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="atividade">Atividade</Label>
              <Select value={atividadeSelecionada} onValueChange={setAtividadeSelecionada}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione uma atividade" />
                </SelectTrigger>
                <SelectContent>
                  {atividades
                    .filter(atividade => 
                      user.role === 'ADM' || 
                      user.turmasVinculadas?.includes(atividade.turmaId)
                    )
                    .map(atividade => {
                      const turma = turmas.find(t => t.id === atividade.turmaId)
                      return (
                        <SelectItem key={atividade.id} value={atividade.id || `atividade-${atividade.nome}`}>
                          {atividade.nome} - {turma?.nome} (Etapa {atividade.etapa})
                        </SelectItem>
                      )
                    })}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="data-chamada">Data da Chamada</Label>
              <Input 
                id="data-chamada"
                type="date" 
                value={dataChamadaNormal}
                onChange={(e) => setDataChamadaNormal(e.target.value)}
              />
            </div>
          </div>

          {/* Activity Info and Students List */}
          {atividade && (
            <div className="space-y-6">
              {/* Activity Information with Enhanced Styling */}
              <div className="bg-gradient-to-r from-muted/30 to-muted/10 border border-muted rounded-lg p-4">
                <div className="flex flex-wrap items-center gap-3">
                  <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20">
                    <span className="font-medium">{turmaAtividade?.nome}</span>
                  </Badge>
                  <Badge variant="outline" className="bg-accent/10 text-accent border-accent/20">
                    Etapa {atividade.etapa}
                  </Badge>
                  <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                    {atividade.pontosMaximos} pontos máximos
                  </Badge>
                  <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                    {atividade.tipo}
                  </Badge>
                  {verificarPontosCompletos(atividade.id, parseInt(atividade.etapa)) && (
                    <Badge className="bg-green-500 text-white border-green-600">
                      ✅ Pontos Completos
                    </Badge>
                  )}
                </div>
              </div>

              {/* Students Selection with Enhanced UI */}
              <div className="space-y-4">
                <div className="flex flex-wrap gap-3">
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => {
                      const novasPresencas: Record<string, boolean> = {}
                      alunosAtividade.forEach(aluno => {
                        novasPresencas[aluno.id] = true
                      })
                      setPresencas(novasPresencas)
                    }}
                    className="flex items-center gap-2 bg-green-50 hover:bg-green-100 text-green-700 border-green-200"
                  >
                    <CheckCircle className="h-4 w-4" />
                    Selecionar Todos
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => {
                      const novasPresencas: Record<string, boolean> = {}
                      alunosAtividade.forEach(aluno => {
                        novasPresencas[aluno.id] = false
                      })
                      setPresencas(novasPresencas)
                    }}
                    className="flex items-center gap-2 bg-red-50 hover:bg-red-100 text-red-700 border-red-200"
                  >
                    <XCircle className="h-4 w-4" />
                    Desmarcar Todos
                  </Button>
                </div>

                {/* Students Grid with Enhanced Layout */}
                <div className="bg-muted/20 border border-muted rounded-lg p-4">
                  <h4 className="text-sm font-medium text-muted-foreground mb-3">
                    Alunos da Atividade ({alunosAtividade.length} total)
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-80 overflow-y-auto">
                    {alunosAtividade.map(aluno => (
                      <div key={aluno.id} className="flex items-center space-x-3 p-3 hover:bg-card rounded-lg transition-colors border border-transparent hover:border-border">
                        <Checkbox 
                          id={aluno.id}
                          checked={presencas[aluno.id] || false}
                          onCheckedChange={(checked) => {
                            setPresencas(prev => ({
                              ...prev,
                              [aluno.id]: checked as boolean
                            }))
                          }}
                          className="data-[state=checked]:bg-green-600 data-[state=checked]:border-green-600"
                        />
                        <Label htmlFor={aluno.id} className="flex-1 cursor-pointer font-medium">
                          {aluno.nome}
                        </Label>
                        {presencas[aluno.id] && (
                          <CheckCircle className="h-4 w-4 text-green-600" />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Footer with Summary and Save Button */}
              <div className="bg-gradient-to-r from-primary/5 to-accent/5 border border-primary/10 rounded-lg p-6">
                <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                  <div className="text-center md:text-left">
                    <div className="text-lg font-semibold text-foreground">
                      {presencas && typeof presencas === 'object' 
                        ? Object.values(presencas).filter(Boolean).length 
                        : 0} de {alunosAtividade.length} alunos presentes
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Data: {new Date(dataChamadaNormal).toLocaleDateString('pt-BR')}
                    </div>
                  </div>
                  <Button 
                    onClick={salvarChamadaNormal}
                    disabled={salvando || alunosAtividade.length === 0}
                    size="lg"
                    className="flex items-center gap-3 min-w-[160px] h-12 bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70"
                  >
                    {salvando ? (
                      <>
                        <Clock className="h-5 w-5 animate-spin" />
                        Salvando...
                      </>
                    ) : (
                      <>
                        <Save className="h-5 w-5" />
                        Salvar Chamada
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
      </div>
    </div>
  )
}