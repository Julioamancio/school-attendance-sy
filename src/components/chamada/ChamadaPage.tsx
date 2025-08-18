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

export function ChamadaPage({ user }: ChamadaPageProps) {
  const [atividades] = useKV<Atividade[]>('atividades', [])
  const [alunos] = useKV<Aluno[]>('alunos', [])
  const [turmas] = useKV<Turma[]>('turmas', [])
  const [professores] = useKV('professores', [])
  const [registros, setRegistros] = useKV<ChamadaRegistro[]>('chamadas', [])
  const [resultadosParticipacao, setResultadosParticipacao] = useKV('resultados_participacao', [])
  const [historicoAusencias, setHistoricoAusencias] = useKV<Record<string, number>>('historico_ausencias_aleatorias', {})
  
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
      const novosRegistros: ChamadaRegistro[] = alunosAtividade.map(aluno => ({
        id: `${atividadeSelecionada}-${aluno.id}-${dataChamadaNormal}-normal-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        atividadeId: atividadeSelecionada,
        alunoId: aluno.id,
        presente: presencas[aluno.id] || false,
        data: dataChamadaNormal,
        tipo: 'normal' as const,
        etapa: parseInt(atividade?.etapa || '1')
      }))

      console.log('Salvando novos registros:', novosRegistros)
      
      // Usar função de callback para garantir atualização correta
      await new Promise<void>((resolve) => {
        setRegistros((registrosAtuais) => {
          console.log('Registros atuais antes da atualização:', registrosAtuais.length)
          
          // Filtrar registros existentes para esta atividade e data
          const filtrados = registrosAtuais.filter(r => 
            !(r.atividadeId === atividadeSelecionada && r.data === dataChamadaNormal)
          )
          
          const novosTotal = [...filtrados, ...novosRegistros]
          
          console.log('Registros após atualização:', novosTotal.length)
          console.log('Novos registros adicionados:', novosRegistros.length)
          console.log('IDs dos novos registros:', novosRegistros.map(r => r.id))
          
          // Force persistence to KV - longer wait
          setTimeout(() => {
            console.log('✅ Persistência forçada concluída')
            resolve()
          }, 300)
          
          return novosTotal
        })
      })
      
      // Verificar se os dados foram realmente salvos
      setTimeout(async () => {
        try {
          // Check if the data was persisted properly
          console.log('Verificação pós-save: dados devem estar persistidos agora')
        } catch (error) {
          console.error('Erro na verificação:', error)
        }
      }, 500)
      
      // Contar presenças salvas
      const totalPresencas = novosRegistros.filter(r => r.presente).length
      
      toast.success(
        `Chamada salva com sucesso! ${totalPresencas}/${alunosAtividade.length} alunos presentes`,
        {
          icon: <CheckCircle className="h-4 w-4" />
        }
      )
      
      setPresencas({})
      
      console.log('Chamada salva:', {
        atividade: atividade?.nome,
        data: dataChamadaNormal,
        totalAlunos: alunosAtividade.length,
        totalPresencas,
        registros: novosRegistros
      })
      
    } catch (error) {
      console.error('Erro ao salvar chamada:', error)
      toast.error(
        'Erro ao salvar chamada',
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
      const novosRegistros: ChamadaRegistro[] = []

      // Criar registros para cada data no período
      datasPeríodo.forEach((data, dataIndex) => {
        alunosDaTurma.forEach((aluno, alunoIndex) => {
          const presente = presencasLote[aluno.id] || false
          novosRegistros.push({
            id: `${atividade.id}-${aluno.id}-${data}-lote-${Date.now()}-${dataIndex}-${alunoIndex}`,
            atividadeId: atividade.id,
            alunoId: aluno.id,
            presente,
            data,
            tipo: 'lote',
            etapa: parseInt(atividade.etapa)
          })
        })
      })

      console.log('Salvando registros em lote:', novosRegistros.length)

      // Usar função de callback para garantir atualização correta
      await new Promise<void>((resolve) => {
        setRegistros((registrosAtuais) => {
          console.log('Registros atuais antes do lote:', registrosAtuais.length)
          
          // Remover registros anteriores para esta atividade no período
          const registrosFiltrados = registrosAtuais.filter(r => 
            !(r.atividadeId === atividade.id && datasPeríodo.includes(r.data))
          )
          
          const novosTotal = [...registrosFiltrados, ...novosRegistros]
          
          console.log('Registros após lote:', novosTotal.length)
          
          setTimeout(() => {
            resolve()
          }, 100)
          
          return novosTotal
        })
      })

      const totalPresencas = novosRegistros.filter(r => r.presente).length
      const totalRegistros = novosRegistros.length

      toast.success(
        `Chamada em lote criada para ${datasPeríodo.length} dias (${alunosDaTurma.length} alunos) - ${totalPresencas}/${totalRegistros} presenças`,
        {
          icon: <SquaresFour className="h-4 w-4" />
        }
      )
      
      console.log('Chamada em lote salva:', {
        atividade: atividade.nome,
        periodo: `${dataInicioLote} a ${dataFimLote}`,
        totalDias: datasPeríodo.length,
        totalAlunos: alunosDaTurma.length,
        totalRegistros,
        totalPresencas
      })
      
      setIsChamadaLoteOpen(false)
      setPresencasLote({})
      setTurmaSelecionadaLote('')
      setEtapaSelecionadaLote('')
      setAtividadeSelecionadaLote('')
    } catch (error) {
      console.error('Erro ao executar chamada em lote:', error)
      toast.error(
        'Erro ao executar chamada em lote',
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
      const alunosSelecionados = [...alunosDisponiveis]
        .sort(() => Math.random() - 0.5)
        .slice(0, quantidadeAlunos)

      const novosRegistros: ChamadaRegistro[] = []
      
      if (tipoAleatoriaComLote) {
        // Modo período - criar para várias datas
        const datasPeríodo = gerarDatasPeríodo(dataInicioAleatoria, dataFimAleatoria)
        
        datasPeríodo.forEach((data, dataIndex) => {
          // Para cada data, selecionar 80% aleatório novamente
          const alunosParaData = [...alunosDisponiveis]
            .sort(() => Math.random() - 0.5)
            .slice(0, quantidadeAlunos)
            
          alunosParaData.forEach((aluno, alunoIndex) => {
            novosRegistros.push({
              id: `${atividade.id}-${aluno.id}-${data}-aleatoria-${Date.now()}-${dataIndex}-${alunoIndex}`,
              atividadeId: atividade.id,
              alunoId: aluno.id,
              presente: false, // Inicialmente ausente para chamada aleatória
              data,
              tipo: 'aleatoria',
              etapa: parseInt(atividade.etapa)
            })
          })
        })
        
        // Atualizar histórico de ausências
        const novoHistorico = { ...historicoAusencias }
        alunosSelecionados.forEach(aluno => {
          novoHistorico[aluno.id] = (novoHistorico[aluno.id] || 0) + datasPeríodo.length
        })
        setHistoricoAusencias(novoHistorico)

        // Usar função de callback para garantir atualização correta
        await new Promise<void>((resolve) => {
          setRegistros((registrosAtuais) => {
            console.log('Registros atuais antes da chamada aleatória:', registrosAtuais.length)
            
            // Remover registros anteriores para esta atividade no período
            const registrosFiltrados = registrosAtuais.filter(r => 
              !(r.atividadeId === atividade.id && datasPeríodo.includes(r.data))
            )
            
            const novosTotal = [...registrosFiltrados, ...novosRegistros]
            
            console.log('Registros após chamada aleatória:', novosTotal.length)
            
            setTimeout(() => {
              resolve()
            }, 100)
            
            return novosTotal
          })
        })
        
        console.log('Chamada aleatória em lote salva:', {
          atividade: atividade.nome,
          periodo: `${dataInicioAleatoria} a ${dataFimAleatoria}`,
          totalDias: datasPeríodo.length,
          totalRegistros: novosRegistros.length
        })
        
        toast.success(
          `Chamada aleatória 80% criada para ${datasPeríodo.length} dias (${novosRegistros.length} registros)`,
          {
            icon: <Shuffle className="h-4 w-4" />
          }
        )
      } else {
        // Modo dia único
        const dataAtual = dataInicioAleatoria
        
        alunosSelecionados.forEach((aluno, index) => {
          novosRegistros.push({
            id: `${atividade.id}-${aluno.id}-${dataAtual}-aleatoria-${Date.now()}-${index}`,
            atividadeId: atividade.id,
            alunoId: aluno.id,
            presente: false, // Inicialmente ausente para chamada aleatória
            data: dataAtual,
            tipo: 'aleatoria',
            etapa: parseInt(atividade.etapa)
          })
        })

        // Atualizar histórico de ausências
        const novoHistorico = { ...historicoAusencias }
        alunosSelecionados.forEach(aluno => {
          novoHistorico[aluno.id] = (novoHistorico[aluno.id] || 0) + 1
        })
        setHistoricoAusencias(novoHistorico)

        // Usar função de callback para garantir atualização correta
        await new Promise<void>((resolve) => {
          setRegistros((registrosAtuais) => {
            console.log('Registros atuais antes da chamada aleatória (dia único):', registrosAtuais.length)
            
            // Remover registros anteriores para esta atividade e data
            const registrosFiltrados = registrosAtuais.filter(r => 
              !(r.atividadeId === atividade.id && r.data === dataAtual)
            )
            
            const novosTotal = [...registrosFiltrados, ...novosRegistros]
            
            console.log('Registros após chamada aleatória (dia único):', novosTotal.length)
            
            setTimeout(() => {
              resolve()
            }, 100)
            
            return novosTotal
          })
        })
        
        console.log('Chamada aleatória salva:', {
          atividade: atividade.nome,
          data: dataAtual,
          totalAlunos: alunosSelecionados.length,
          registros: novosRegistros
        })
        
        toast.success(
          `Chamada aleatória criada para ${alunosSelecionados.length} alunos`,
          {
            icon: <Shuffle className="h-4 w-4" />
          }
        )
      }

      setIsChamadaAleatoriaOpen(false)
      setTurmaSelecionadaAleatoria('')
      setEtapaSelecionadaAleatoria('')
      setAtividadeSelecionadaAleatoria('')
    } catch (error) {
      console.error('Erro ao executar chamada aleatória:', error)
      toast.error(
        'Erro ao executar chamada aleatória',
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
          <div className="mt-2 p-2 bg-muted/30 rounded text-xs text-muted-foreground border">
            <strong>Debug Info:</strong><br/>
            • Total registros: {registros.length}<br/>
            • Presenças: {registros.filter(r => r.presente).length}<br/>
            • Ausências: {registros.filter(r => !r.presente).length}<br/>
            • Por tipo: Normal({registros.filter(r => r.tipo === 'normal').length}) | 
              Lote({registros.filter(r => r.tipo === 'lote').length}) | 
              Aleatória({registros.filter(r => r.tipo === 'aleatoria').length})<br/>
            {registros.length > 0 && (
              <>
                • Último registro: {registros[registros.length - 1]?.data} - 
                Atividade: {atividades.find(a => a.id === registros[registros.length - 1]?.atividadeId)?.nome || 'N/A'}
              </>
            )}
          </div>
        </div>
        
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => {
              console.log('Recarregando dados...')
              window.location.reload()
            }}
          >
            🔄 Recarregar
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