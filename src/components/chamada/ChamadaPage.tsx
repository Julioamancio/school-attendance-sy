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
  
  // Função para forçar salvamento direto no KV
  const forceSave = async (key: string, data: any) => {
    try {
      await spark.kv.set(key, data)
      const verificacao = await spark.kv.get(key)
      const sucesso = Array.isArray(verificacao) && Array.isArray(data) 
        ? verificacao.length === data.length 
        : verificacao !== undefined
      console.log(`💾 SALVAMENTO FORÇADO [${key}]:`, { sucesso, tamanho: Array.isArray(data) ? data.length : typeof data })
      return sucesso
    } catch (error) {
      console.error(`❌ ERRO NO SALVAMENTO [${key}]:`, error)
      return false
    }
  }
  
  // Debug effect to track changes in registros and provide more detailed logging
  useEffect(() => {
    console.log('=== DEBUG: Registros de chamada atualizados ===', {
      total: registros.length,
      porTipo: {
        normal: registros.filter(r => r.tipo === 'normal').length,
        lote: registros.filter(r => r.tipo === 'lote').length,
        aleatoria: registros.filter(r => r.tipo === 'aleatoria').length
      },
      porPresenca: {
        presentes: registros.filter(r => r.presente).length,
        ausentes: registros.filter(r => !r.presente).length
      },
      porEtapa: {
        etapa1: registros.filter(r => r.etapa === 1).length,
        etapa2: registros.filter(r => r.etapa === 2).length,
        etapa3: registros.filter(r => r.etapa === 3).length
      },
      exemplos: registros.slice(0, 3).map(r => ({
        id: r.id,
        atividade: r.atividadeId,
        aluno: r.alunoId,
        presente: r.presente,
        data: r.data,
        tipo: r.tipo,
        etapa: r.etapa
      })),
      idsRegistros: registros.map(r => r.id).slice(0, 5)
    })
    
    // Verificar se há dados duplicados
    const idsUnicos = new Set(registros.map(r => r.id))
    if (idsUnicos.size !== registros.length) {
      console.warn('ATENÇÃO: IDs duplicados encontrados!', {
        totalRegistros: registros.length,
        idsUnicos: idsUnicos.size,
        diferenca: registros.length - idsUnicos.size
      })
    }
  }, [registros])
  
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

  // Função para salvar chamada normal
  const salvarChamadaNormal = async () => {
    if (!atividadeSelecionada) {
      toast.error(
        'Selecione uma atividade',
        {
          icon: <XCircle className="h-4 w-4" />
        }
      )
      return
    }

    if (alunosAtividade.length === 0) {
      toast.error(
        'Nenhum aluno encontrado para esta atividade',
        {
          icon: <XCircle className="h-4 w-4" />
        }
      )
      return
    }

    setSalvando(true)
    
    try {
      // Garantir que temos dados válidos
      if (!atividade) {
        throw new Error('Atividade não encontrada')
      }

      // Criar novos registros de chamada com IDs únicos mais seguros
      const timestamp = Date.now()
      const novosRegistros: ChamadaRegistro[] = alunosAtividade.map((aluno, index) => ({
        id: `chamada-normal-${timestamp}-${index}-${Math.random().toString(36).substring(2, 15)}`,
        atividadeId: atividadeSelecionada,
        alunoId: aluno.id,
        presente: presencas[aluno.id] || false,
        data: dataChamadaNormal,
        tipo: 'normal' as const,
        etapa: parseInt(atividade.etapa)
      }))

      console.log('🔄 SALVANDO CHAMADA NORMAL:', {
        atividadeNome: atividade.nome,
        atividadeId: atividadeSelecionada,
        data: dataChamadaNormal,
        totalAlunos: alunosAtividade.length,
        presentes: novosRegistros.filter(r => r.presente).length,
        ausentes: novosRegistros.filter(r => !r.presente).length,
        novosRegistros: novosRegistros.map(r => ({ id: r.id, alunoNome: alunos.find(a => a.id === r.alunoId)?.nome, presente: r.presente }))
      })
      
      // FORÇA A PERSISTÊNCIA: Usar setRegistros de forma mais robusta
      console.log('📊 PREPARANDO PARA SALVAR:', {
        registrosAtuais: registros.length,
        novosParaSalvar: novosRegistros.length
      })
      
      // Remover registros anteriores APENAS para esta atividade e data específica
      const registrosFiltrados = registros.filter(r => 
        !(r.atividadeId === atividadeSelecionada && 
          r.data === dataChamadaNormal && 
          r.tipo === 'normal')
      )
      
      // Adicionar novos registros
      const registrosFinais = [...registrosFiltrados, ...novosRegistros]
      
      console.log('✅ ATUALIZANDO REGISTROS:', {
        registrosAnteriores: registros.length,
        registrosFiltrados: registrosFiltrados.length,
        novosAdicionados: novosRegistros.length,
        totalFinal: registrosFinais.length,
        removidos: registros.length - registrosFiltrados.length
      })
      
      // Atualizar estado de uma vez
      setRegistros(registrosFinais)
      
      // Aguardar um momento para o estado se propagar
      await new Promise(resolve => setTimeout(resolve, 100))

      // Calcular pontuação para atividades de participação
      if (atividade.tipo === 'Participação') {
        console.log('📈 CALCULANDO PONTUAÇÃO DE PARTICIPAÇÃO...')
        
        const novosResultados = [...resultadosParticipacao]
        const pontosPorPresenca = atividade.pontosMaximos / atividade.quantidadeAulas
        
        console.log('Pontos por presença:', pontosPorPresenca, {
          pontosMaximos: atividade.pontosMaximos,
          quantidadeAulas: atividade.quantidadeAulas
        })
        
        novosRegistros.forEach(registro => {
          if (registro.presente) {
            const resultadoExistenteIndex = novosResultados.findIndex(r => 
              r.alunoId === registro.alunoId && 
              r.atividadeId === registro.atividadeId
            )
            
            if (resultadoExistenteIndex >= 0) {
              // Atualizar resultado existente
              novosResultados[resultadoExistenteIndex].pontos += pontosPorPresenca
              novosResultados[resultadoExistenteIndex].presencas += 1
              novosResultados[resultadoExistenteIndex].dataUltimaAtualizacao = new Date().toISOString()
            } else {
              // Criar novo resultado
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
        
        console.log('📈 RESULTADOS DE PARTICIPAÇÃO ATUALIZADOS:', {
          anterior: resultadosParticipacao.length,
          novo: novosResultados.length,
          pontosCalculados: novosResultados.map(r => ({
            alunoId: r.alunoId,
            pontos: r.pontos,
            presencas: r.presencas
          }))
        })
        
        // Atualizar resultados
        setResultadosParticipacao(novosResultados)
        
        // Aguardar propagação
        await new Promise(resolve => setTimeout(resolve, 50))
      }

      // Verificar se os dados foram salvos com forçamento direto
      const sucesso1 = await forceSave('chamadas', registros)
      const sucesso2 = atividade.tipo === 'Participação' ? await forceSave('resultados_participacao', resultadosParticipacao) : true
      
      if (!sucesso1 || !sucesso2) {
        console.warn('⚠️ Salvamento automático falhou, tentando novamente...')
        
        // Tentar novamente após delay
        await new Promise(resolve => setTimeout(resolve, 500))
        await forceSave('chamadas', registros)
        if (atividade.tipo === 'Participação') {
          await forceSave('resultados_participacao', resultadosParticipacao)
        }
      }
      
      const totalPresencas = novosRegistros.filter(r => r.presente).length
      
      toast.success(
        `✅ Chamada salva! ${totalPresencas}/${alunosAtividade.length} presentes`,
        {
          icon: <CheckCircle className="h-4 w-4" />
        }
      )
      
      console.log('✅ CHAMADA SALVA COM SUCESSO:', {
        atividade: atividade.nome,
        data: dataChamadaNormal,
        totalAlunos: alunosAtividade.length,
        totalPresencas,
        tipo: atividade.tipo,
        registrosGerados: novosRegistros.length
      })
      
      // Limpar formulário apenas após sucesso confirmado
      setPresencas({})
      
    } catch (error) {
      console.error('❌ ERRO CRÍTICO AO SALVAR CHAMADA:', error)
      toast.error(
        `Erro ao salvar: ${error instanceof Error ? error.message : 'Erro desconhecido'}`,
        {
          icon: <XCircle className="h-4 w-4" />
        }
      )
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

      const datasPeríodo = gerarDatasPeríodo(dataInicioLote, dataFimLote)
      const timestamp = Date.now()
      const novosRegistros: ChamadaRegistro[] = []

      // Criar registros para cada data no período
      datasPeríodo.forEach((data, dataIndex) => {
        alunosDaTurma.forEach((aluno, alunoIndex) => {
          const presente = presencasLote[aluno.id] || false
          novosRegistros.push({
            id: `lote-${timestamp}-${dataIndex}-${alunoIndex}-${Math.random().toString(36).substring(2, 15)}`,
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
        alunos: alunosDaTurma.length,
        presentes: novosRegistros.filter(r => r.presente).length
      })

      // Atualizar registros de forma mais robusta
      const sucesso = await new Promise<boolean>((resolve) => {
        setRegistros((registrosAtuais) => {
          try {
            console.log('📊 Estado atual (lote):', {
              registrosExistentes: registrosAtuais.length,
              novosRegistros: novosRegistros.length
            })
            
            // Remover registros anteriores para esta atividade no período
            const registrosFiltrados = registrosAtuais.filter(r => 
              !(r.atividadeId === atividade.id && datasPeríodo.includes(r.data) && r.tipo === 'lote')
            )
            
            const registrosAtualizados = [...registrosFiltrados, ...novosRegistros]
            
            console.log('✅ Registros em lote atualizados:', {
              total: registrosAtualizados.length,
              removidos: registrosAtuais.length - registrosFiltrados.length,
              adicionados: novosRegistros.length
            })
            
            setTimeout(() => resolve(true), 100)
            return registrosAtualizados
          } catch (error) {
            console.error('❌ ERRO AO ATUALIZAR REGISTROS (LOTE):', error)
            resolve(false)
            return registrosAtuais
          }
        })
      })

      if (!sucesso) {
        throw new Error('Falha ao persistir dados da chamada em lote')
      }

      // Calcular pontuação para atividades de participação
      if (atividade.tipo === 'Participação') {
        console.log('📈 CALCULANDO PONTUAÇÃO DE PARTICIPAÇÃO (LOTE)...')
        
        await new Promise<void>((resolve) => {
          setResultadosParticipacao((resultadosAtuais) => {
            try {
              const novosResultados = [...resultadosAtuais]
              const pontosPorPresenca = atividade.pontosMaximos / atividade.quantidadeAulas
              
              novosRegistros.forEach(registro => {
                if (registro.presente) {
                  const resultadoExistenteIndex = novosResultados.findIndex(r => 
                    r.alunoId === registro.alunoId && 
                    r.atividadeId === registro.atividadeId
                  )
                  
                  if (resultadoExistenteIndex >= 0) {
                    novosResultados[resultadoExistenteIndex].pontos += pontosPorPresenca
                    novosResultados[resultadoExistenteIndex].presencas += 1
                    novosResultados[resultadoExistenteIndex].dataUltimaAtualizacao = new Date().toISOString()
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
              
              console.log('📈 Resultados de participação (lote) atualizados:', novosResultados.length)
              setTimeout(resolve, 50)
              return novosResultados
            } catch (error) {
              console.error('⚠️ Erro ao calcular pontuação (lote):', error)
              resolve()
              return resultadosAtuais
            }
          })
        })
      }

      const totalPresencas = novosRegistros.filter(r => r.presente).length
      const totalRegistros = novosRegistros.length

      toast.success(
        `✅ Chamada em lote criada! ${datasPeríodo.length} dias, ${alunosDaTurma.length} alunos - ${totalPresencas}/${totalRegistros} presenças`,
        {
          icon: <SquaresFour className="h-4 w-4" />
        }
      )
      
      console.log('✅ CHAMADA EM LOTE SALVA COM SUCESSO:', {
        atividade: atividade.nome,
        periodo: `${dataInicioLote} a ${dataFimLote}`,
        totalDias: datasPeríodo.length,
        totalAlunos: alunosDaTurma.length,
        totalRegistros,
        totalPresencas,
        tipo: atividade.tipo
      })
      
      // Limpar formulário
      setIsChamadaLoteOpen(false)
      setPresencasLote({})
      setTurmaSelecionadaLote('')
      setEtapaSelecionadaLote('')
      setAtividadeSelecionadaLote('')
      
    } catch (error) {
      console.error('❌ ERRO CRÍTICO AO EXECUTAR CHAMADA EM LOTE:', error)
      toast.error(
        `Erro ao executar chamada em lote: ${error instanceof Error ? error.message : 'Erro desconhecido'}`,
        {
          icon: <XCircle className="h-4 w-4" />
        }
      )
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
        
      } else {
        // Modo dia único
        const dataAtual = dataInicioAleatoria
        const alunosSelecionadosAusencia = [...alunosDisponiveis]
          .sort(() => Math.random() - 0.5)
          .slice(0, quantidadeAlunos)
        
        // Todos os alunos da turma recebem registro
        alunosDaTurma.forEach((aluno, index) => {
          const presente = !alunosSelecionadosAusencia.includes(aluno) // Ausente se foi selecionado
          novosRegistros.push({
            id: `aleatoria-${timestamp}-0-${index}-${Math.random().toString(36).substring(2, 15)}`,
            atividadeId: atividade.id,
            alunoId: aluno.id,
            presente,
            data: dataAtual,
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
        
        console.log('🔄 EXECUTANDO CHAMADA ALEATÓRIA (DIA ÚNICO):', {
          atividade: atividade.nome,
          data: dataAtual,
          totalRegistros: novosRegistros.length,
          alunos: alunosDaTurma.length,
          presentes: novosRegistros.filter(r => r.presente).length,
          ausentesAleatorios: alunosSelecionadosAusencia.length
        })
      }

      // Atualizar registros de forma mais robusta
      const sucesso = await new Promise<boolean>((resolve) => {
        setRegistros((registrosAtuais) => {
          try {
            console.log('📊 Estado atual (aleatória):', {
              registrosExistentes: registrosAtuais.length,
              novosRegistros: novosRegistros.length
            })
            
            const datasAfetadas = tipoAleatoriaComLote 
              ? gerarDatasPeríodo(dataInicioAleatoria, dataFimAleatoria)
              : [dataInicioAleatoria]
            
            // Remover registros anteriores para esta atividade nas datas afetadas
            const registrosFiltrados = registrosAtuais.filter(r => 
              !(r.atividadeId === atividade.id && datasAfetadas.includes(r.data) && r.tipo === 'aleatoria')
            )
            
            const registrosAtualizados = [...registrosFiltrados, ...novosRegistros]
            
            console.log('✅ Registros aleatórios atualizados:', {
              total: registrosAtualizados.length,
              removidos: registrosAtuais.length - registrosFiltrados.length,
              adicionados: novosRegistros.length
            })
            
            setTimeout(() => resolve(true), 100)
            return registrosAtualizados
          } catch (error) {
            console.error('❌ ERRO AO ATUALIZAR REGISTROS (ALEATÓRIA):', error)
            resolve(false)
            return registrosAtuais
          }
        })
      })

      if (!sucesso) {
        throw new Error('Falha ao persistir dados da chamada aleatória')
      }

      // Calcular pontuação para atividades de participação
      if (atividade.tipo === 'Participação') {
        console.log('📈 CALCULANDO PONTUAÇÃO DE PARTICIPAÇÃO (ALEATÓRIA)...')
        
        await new Promise<void>((resolve) => {
          setResultadosParticipacao((resultadosAtuais) => {
            try {
              const novosResultados = [...resultadosAtuais]
              const pontosPorPresenca = atividade.pontosMaximos / atividade.quantidadeAulas
              
              novosRegistros.forEach(registro => {
                if (registro.presente) {
                  const resultadoExistenteIndex = novosResultados.findIndex(r => 
                    r.alunoId === registro.alunoId && 
                    r.atividadeId === registro.atividadeId
                  )
                  
                  if (resultadoExistenteIndex >= 0) {
                    novosResultados[resultadoExistenteIndex].pontos += pontosPorPresenca
                    novosResultados[resultadoExistenteIndex].presencas += 1
                    novosResultados[resultadoExistenteIndex].dataUltimaAtualizacao = new Date().toISOString()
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
              
              console.log('📈 Resultados de participação (aleatória) atualizados:', novosResultados.length)
              setTimeout(resolve, 50)
              return novosResultados
            } catch (error) {
              console.error('⚠️ Erro ao calcular pontuação (aleatória):', error)
              resolve()
              return resultadosAtuais
            }
          })
        })
      }

      const totalPresencas = novosRegistros.filter(r => r.presente).length
      const totalAusencias = novosRegistros.filter(r => !r.presente).length
      
      if (tipoAleatoriaComLote) {
        const datasPeríodo = gerarDatasPeríodo(dataInicioAleatoria, dataFimAleatoria)
        toast.success(
          `✅ Chamada aleatória 80% criada para ${datasPeríodo.length} dias! ${totalPresencas} presenças, ${totalAusencias} ausências`,
          {
            icon: <Shuffle className="h-4 w-4" />
          }
        )
      } else {
        toast.success(
          `✅ Chamada aleatória criada! ${totalPresencas} presenças, ${totalAusencias} ausências aleatórias`,
          {
            icon: <Shuffle className="h-4 w-4" />
          }
        )
      }

      console.log('✅ CHAMADA ALEATÓRIA SALVA COM SUCESSO:', {
        atividade: atividade.nome,
        tipo: tipoAleatoriaComLote ? 'período' : 'dia único',
        totalRegistros: novosRegistros.length,
        totalPresencas,
        totalAusencias
      })

      // Limpar formulário
      setIsChamadaAleatoriaOpen(false)
      setTurmaSelecionadaAleatoria('')
      setEtapaSelecionadaAleatoria('')
      setAtividadeSelecionadaAleatoria('')
      
    } catch (error) {
      console.error('❌ ERRO CRÍTICO AO EXECUTAR CHAMADA ALEATÓRIA:', error)
      toast.error(
        `Erro ao executar chamada aleatória: ${error instanceof Error ? error.message : 'Erro desconhecido'}`,
        {
          icon: <XCircle className="h-4 w-4" />
        }
      )
    }
  }

  // Função para deletar registro
  const deletarRegistro = (registroId: string) => {
    setRegistros((registrosAtuais) => {
      const novosRegistros = registrosAtuais.filter(r => r.id !== registroId)
      console.log('Registro deletado:', { registroId, registrosRestantes: novosRegistros.length })
      return novosRegistros
    })
    toast.success(
      'Registro deletado',
      {
        icon: <Trash2 className="h-4 w-4" />
      }
    )
  }

  // Função para editar presença
  const editarPresenca = (registroId: string, presente: boolean) => {
    setRegistros((registrosAtuais) => {
      const novosRegistros = registrosAtuais.map(r => 
        r.id === registroId ? { ...r, presente } : r
      )
      console.log('Presença editada:', { registroId, presente })
      return novosRegistros
    })
    toast.success(
      'Presença atualizada',
      {
        icon: <Edit className="h-4 w-4" />
      }
    )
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Lançamento de Chamada</h1>
          <p className="text-muted-foreground">Registre a presença dos alunos nas atividades</p>
          
          {/* Debug info */}
          <div className="mt-2 p-3 bg-muted/30 rounded text-xs text-muted-foreground border">
            <strong>Debug Info (CSA Chamada):</strong><br/>
            • Total registros salvos: {registros.length}<br/>
            • Presenças: {registros.filter(r => r.presente).length}<br/>
            • Ausências: {registros.filter(r => !r.presente).length}<br/>
            • Por tipo: Normal({registros.filter(r => r.tipo === 'normal').length}) | 
              Lote({registros.filter(r => r.tipo === 'lote').length}) | 
              Aleatória({registros.filter(r => r.tipo === 'aleatoria').length})<br/>
            • Resultados participação: {resultadosParticipacao.length}<br/>
            {registros.length > 0 && (
              <>
                • Último registro: {registros[registros.length - 1]?.data} - 
                Atividade: {atividades.find(a => a.id === registros[registros.length - 1]?.atividadeId)?.nome || 'N/A'} - 
                Presente: {registros[registros.length - 1]?.presente ? '✅' : '❌'}<br/>
                • IDs exemplo: {registros.slice(-2).map(r => r.id.substring(0, 20)).join(', ')}...
              </>
            )}
            <br/>
            <button 
              onClick={() => {
                console.log('=== DADOS COMPLETOS DEBUG ===')
                console.log('Registros:', registros)
                console.log('Resultados participação:', resultadosParticipacao)
                console.log('Atividades:', atividades)
                console.log('Alunos:', alunos)
              }}
              className="mt-1 px-2 py-1 bg-primary/20 rounded text-xs hover:bg-primary/30"
            >
              🐛 Log Completo no Console
            </button>
          </div>
        </div>
        
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => {
              console.log('🔄 Recarregando dados...')
              
              // Force reload all KV data
              setTimeout(() => {
                window.location.reload()
              }, 100)
            }}
          >
            🔄 Recarregar Dados
          </Button>
          
          <Button 
            variant="outline" 
            size="sm"
            onClick={async () => {
              console.log('🔍 VERIFICAÇÃO COMPLETA DA PERSISTÊNCIA...')
              
              try {
                // 1. Verificar dados no KV
                const chamadasKV = await spark.kv.get('chamadas')
                const resultadosKV = await spark.kv.get('resultados_participacao')
                const keys = await spark.kv.keys()
                
                console.log('📦 DADOS NO KV STORAGE:', {
                  chamadasKV: {
                    tipo: typeof chamadasKV,
                    length: Array.isArray(chamadasKV) ? chamadasKV.length : 'N/A',
                    primeiros3: Array.isArray(chamadasKV) ? chamadasKV.slice(0, 3) : 'N/A'
                  },
                  resultadosKV: {
                    tipo: typeof resultadosKV,
                    length: Array.isArray(resultadosKV) ? resultadosKV.length : 'N/A'
                  },
                  todasAsChaves: keys
                })
                
                // 2. Verificar dados no estado React
                console.log('📊 DADOS NO ESTADO REACT:', {
                  registros: {
                    length: registros.length,
                    tipos: {
                      normal: registros.filter(r => r.tipo === 'normal').length,
                      lote: registros.filter(r => r.tipo === 'lote').length,
                      aleatoria: registros.filter(r => r.tipo === 'aleatoria').length
                    },
                    presencas: registros.filter(r => r.presente).length,
                    ausencias: registros.filter(r => !r.presente).length,
                    ultimos3: registros.slice(-3).map(r => ({
                      id: r.id.substring(0, 20),
                      presente: r.presente,
                      data: r.data,
                      tipo: r.tipo
                    }))
                  },
                  resultadosParticipacao: {
                    length: resultadosParticipacao.length,
                    exemplos: resultadosParticipacao.slice(0, 3)
                  }
                })
                
                // 3. Forçar sincronização se houver discrepância
                if (Array.isArray(chamadasKV) && chamadasKV.length !== registros.length) {
                  console.log('⚠️ DISCREPÂNCIA DETECTADA! Forçando sincronização...')
                  
                  setRegistros(chamadasKV)
                  
                  toast.success(
                    `🔄 Dados sincronizados! ${chamadasKV.length} registros carregados`,
                    {
                      icon: <CheckCircle className="h-4 w-4" />
                    }
                  )
                } else {
                  toast.success(
                    '✅ Dados estão sincronizados corretamente',
                    {
                      icon: <CheckCircle className="h-4 w-4" />
                    }
                  )
                }
                
                // 4. Teste de escrita simples
                const testeId = `teste-${Date.now()}`
                await spark.kv.set(`teste_escrita_${testeId}`, { teste: true, timestamp: Date.now() })
                const testeLeitura = await spark.kv.get(`teste_escrita_${testeId}`)
                await spark.kv.delete(`teste_escrita_${testeId}`)
                
                console.log('🧪 TESTE DE ESCRITA/LEITURA:', {
                  escreveu: true,
                  leu: testeLeitura !== undefined,
                  deletou: true,
                  funcionando: testeLeitura !== undefined
                })
                
              } catch (error) {
                console.error('❌ ERRO NA VERIFICAÇÃO:', error)
                toast.error(
                  `Erro na verificação: ${error instanceof Error ? error.message : 'Erro desconhecido'}`,
                  {
                    icon: <XCircle className="h-4 w-4" />
                  }
                )
              }
            }}
          >
            🔍 Verificar Completo
          </Button>
          
          <Button 
            variant="outline" 
            size="sm"
            onClick={async () => {
              console.log('💾 FORÇANDO SALVAMENTO MANUAL COMPLETO...')
              
              try {
                const sucesso1 = await forceSave('chamadas', registros)
                const sucesso2 = await forceSave('resultados_participacao', resultadosParticipacao)
                
                if (sucesso1 && sucesso2) {
                  toast.success(
                    `✅ Salvamento forçado realizado! ${registros.length} registros, ${resultadosParticipacao.length} resultados`,
                    {
                      icon: <CheckCircle className="h-4 w-4" />
                    }
                  )
                  console.log('✅ SALVAMENTO MANUAL COMPLETO CONFIRMADO')
                } else {
                  throw new Error('Falha em um dos salvamentos')
                }
              } catch (error) {
                console.error('❌ ERRO NO SALVAMENTO MANUAL:', error)
                toast.error(
                  `Erro no salvamento: ${error instanceof Error ? error.message : 'Erro desconhecido'}`,
                  {
                    icon: <XCircle className="h-4 w-4" />
                  }
                )
              }
            }}
          >
            💾 Forçar Salvamento
          </Button>
          
          <Button 
            variant="outline" 
            size="sm"
            onClick={async () => {
              console.log('🗑️ LIMPANDO TODOS OS DADOS...')
              
              if (confirm('⚠️ ATENÇÃO: Isso vai deletar TODOS os registros de chamada. Confirma?')) {
                try {
                  setRegistros([])
                  setResultadosParticipacao([])
                  
                  await spark.kv.set('chamadas', [])
                  await spark.kv.set('resultados_participacao', [])
                  
                  toast.success(
                    '🗑️ Todos os dados foram limpos',
                    {
                      icon: <CheckCircle className="h-4 w-4" />
                    }
                  )
                  
                  console.log('🗑️ LIMPEZA COMPLETA REALIZADA')
                } catch (error) {
                  console.error('❌ ERRO NA LIMPEZA:', error)
                  toast.error(
                    'Erro ao limpar dados',
                    {
                      icon: <XCircle className="h-4 w-4" />
                    }
                  )
                }
              }
            }}
          >
            🗑️ Limpar Dados
          </Button>
          
          <Dialog open={isChamadaLoteOpen} onOpenChange={setIsChamadaLoteOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="flex items-center gap-2">
                <SquaresFour className="h-4 w-4" />
                Chamada em Lote
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Chamada em Lote por Período</DialogTitle>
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

          <Dialog open={isChamadaAleatoriaOpen} onOpenChange={setIsChamadaAleatoriaOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="flex items-center gap-2">
                <Shuffle className="h-4 w-4" />
                Chamada 80% Aleatória
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Chamada 80% Aleatória</DialogTitle>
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

          <Dialog open={isVisualizacaoOpen} onOpenChange={setIsVisualizacaoOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="flex items-center gap-2">
                <Users className="h-4 w-4" />
                Ver Chamadas
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-6xl">
              <DialogHeader>
                <DialogTitle>Visualização Organizada de Chamadas</DialogTitle>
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

          <Dialog open={isHistoricoOpen} onOpenChange={setIsHistoricoOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="flex items-center gap-2">
                <History className="h-4 w-4" />
                Histórico
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl">
              <DialogHeader>
                <DialogTitle>Histórico de Chamadas</DialogTitle>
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
        </div>
      </div>

      <Tabs defaultValue="chamada-normal" className="space-y-6">
        <TabsList>
          <TabsTrigger value="chamada-normal">Chamada Normal</TabsTrigger>
        </TabsList>

        <TabsContent value="chamada-normal" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckSquare className="h-5 w-5" />
                Chamada Normal
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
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

              {atividade && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">
                      {turmaAtividade?.nome} - Etapa {atividade.etapa}
                    </Badge>
                    <Badge>
                      {atividade.pontosMaximos} pontos
                    </Badge>
                    {verificarPontosCompletos(atividade.id, parseInt(atividade.etapa)) && (
                      <Badge variant="default" className="bg-green-500">
                        ✅ Pontos Completos
                      </Badge>
                    )}
                  </div>

                  <div className="space-y-3">
                    <div className="flex gap-2">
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
                        className="flex items-center gap-1"
                      >
                        <CheckCircle className="h-3 w-3" />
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
                        className="flex items-center gap-1"
                      >
                        <XCircle className="h-3 w-3" />
                        Desmarcar Todos
                      </Button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {alunosAtividade.map(aluno => (
                        <div key={aluno.id} className="flex items-center space-x-2 p-2 border rounded">
                          <Checkbox 
                            id={aluno.id}
                            checked={presencas[aluno.id] || false}
                            onCheckedChange={(checked) => {
                              setPresencas(prev => ({
                                ...prev,
                                [aluno.id]: checked as boolean
                              }))
                            }}
                          />
                          <Label htmlFor={aluno.id} className="flex-1">
                            {aluno.nome}
                          </Label>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex justify-between items-center">
                    <div className="text-sm text-muted-foreground">
                      {presencas && typeof presencas === 'object' 
                        ? Object.values(presencas).filter(Boolean).length 
                        : 0} de {alunosAtividade.length} alunos presentes
                    </div>
                    <Button 
                      onClick={salvarChamadaNormal}
                      disabled={salvando}
                      className="flex items-center gap-2"
                    >
                      {salvando ? (
                        <Clock className="h-4 w-4 animate-spin" />
                      ) : (
                        <Save className="h-4 w-4" />
                      )}
                      {salvando ? 'Salvando...' : 'Salvar Chamada'}
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}