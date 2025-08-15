import { useState } from 'react'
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

export function ChamadaPage({ user }: ChamadaPageProps) {
  const [atividades] = useKV('atividades', [])
  const [alunos] = useKV('alunos', [])
  const [turmas] = useKV('turmas', [])
  const [professores] = useKV('professores', [])
  const [registros, setRegistros] = useKV<RegistroPresenca[]>('chamadas', [])
  const [resultadosParticipacao, setResultadosParticipacao] = useKV('resultados_participacao', [])
  const [historicoAusencias, setHistoricoAusencias] = useKV<Record<string, number>>('historico_ausencias_aleatorias', {})
  
  const [atividadeSelecionada, setAtividadeSelecionada] = useState('')
  const [presencas, setPresencas] = useState<Record<string, boolean>>({})
  const [salvando, setSalvando] = useState(false)
  const [isChamadaLoteOpen, setIsChamadaLoteOpen] = useState(false)
  const [isHistoricoOpen, setIsHistoricoOpen] = useState(false)
  const [isChamadaAleatoriaOpen, setIsChamadaAleatoriaOpen] = useState(false)
  const [turmaSelecionadaLote, setTurmaSelecionadaLote] = useState('')
  const [alunosSelecionados, setAlunosSelecionados] = useState<string[]>([])
  const [dataChamada, setDataChamada] = useState(new Date().toISOString().split('T')[0])
  const [etapasSelecionadasLote, setEtapasSelecionadasLote] = useState<number[]>([])
  
  // Estados para chamada aleatória específica
  const [turmaSelecionadaAleatoria, setTurmaSelecionadaAleatoria] = useState('')
  const [etapaSelecionadaAleatoria, setEtapaSelecionadaAleatoria] = useState('')
  const [atividadeSelecionadaAleatoria, setAtividadeSelecionadaAleatoria] = useState('')
  const [dataChamadaAleatoria, setDataChamadaAleatoria] = useState(new Date().toISOString().split('T')[0])
  
  // Estados para a visualização organizada
  const [turmaSelecionadaOrganizada, setTurmaSelecionadaOrganizada] = useState('')
  const [etapaSelecionadaOrganizada, setEtapaSelecionadaOrganizada] = useState('')
  const [dataChamadaOrganizada, setDataChamadaOrganizada] = useState(new Date().toISOString().split('T')[0])
  const [presencasOrganizadas, setPresencasOrganizadas] = useState<Record<string, Record<string, boolean>>>({})
  const [editandoAluno, setEditandoAluno] = useState<{ alunoId: string, atividadeId: string } | null>(null)

  // Função para selecionar alunos aleatoriamente com 80% de presentes
  const selecionarAlunosAleatorios = (alunosIds: string[], turmaId?: string) => {
    const totalAlunos = alunosIds.length
    const quantidadePresentes = Math.ceil(totalAlunos * 0.8) // 80% presentes
    
    // Ordenar alunos por menor número de ausências (priorizar quem teve menos faltas)
    const alunosComAusencias = alunosIds.map(alunoId => ({
      alunoId,
      ausencias: historicoAusencias[alunoId] || 0
    })).sort((a, b) => a.ausencias - b.ausencias)
    
    // Dividir em grupos: menos ausências, médias, mais ausências
    const terco = Math.ceil(alunosComAusencias.length / 3)
    const grupoMenosAusencias = alunosComAusencias.slice(0, terco)
    const grupoMedioAusencias = alunosComAusencias.slice(terco, terco * 2)
    const grupoMaisAusencias = alunosComAusencias.slice(terco * 2)
    
    // Estratégia balanceada: selecionar mais do grupo com menos ausências
    const presentesGrupo1 = Math.min(grupoMenosAusencias.length, Math.ceil(quantidadePresentes * 0.6))
    const presentesGrupo2 = Math.min(grupoMedioAusencias.length, Math.ceil((quantidadePresentes - presentesGrupo1) * 0.7))
    const presentesGrupo3 = quantidadePresentes - presentesGrupo1 - presentesGrupo2
    
    // Embaralhar cada grupo e selecionar
    const shuffleArray = (array: any[]) => {
      const shuffled = [...array]
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
      }
      return shuffled
    }
    
    const presentesSelecionados = [
      ...shuffleArray(grupoMenosAusencias).slice(0, presentesGrupo1),
      ...shuffleArray(grupoMedioAusencias).slice(0, presentesGrupo2),
      ...shuffleArray(grupoMaisAusencias).slice(0, Math.max(0, presentesGrupo3))
    ]
    
    const ausentesSelecionados = alunosComAusencias.filter(
      aluno => !presentesSelecionados.find(p => p.alunoId === aluno.alunoId)
    )
    
    // Atualizar histórico de ausências
    const novoHistorico = { ...historicoAusencias }
    ausentesSelecionados.forEach(aluno => {
      novoHistorico[aluno.alunoId] = (novoHistorico[aluno.alunoId] || 0) + 1
    })
    setHistoricoAusencias(novoHistorico)
    
    // Retornar mapeamento de presenças
    const presencasAleatorias: Record<string, boolean> = {}
    alunosIds.forEach(alunoId => {
      presencasAleatorias[alunoId] = presentesSelecionados.some(p => p.alunoId === alunoId)
    })
    
    return presencasAleatorias
  }
  
  const dataAtual = new Date().toLocaleDateString('pt-BR', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })

  // Funções para visualização organizada
  const getAtividadesPorTurmaEEtapa = () => {
    if (!turmaSelecionadaOrganizada || !etapaSelecionadaOrganizada) return []
    
    return atividades.filter((atividade: any) => 
      atividade.turmaId === turmaSelecionadaOrganizada &&
      atividade.etapa === parseInt(etapaSelecionadaOrganizada) &&
      (user.role === 'ADM' || atividade.professorId === user.id)
    )
  }

  const getAlunosDaTurmaOrganizada = () => {
    if (!turmaSelecionadaOrganizada) return []
    return alunos.filter((aluno: any) => aluno.turmaId === turmaSelecionadaOrganizada)
  }

  const getRegistroExistente = (alunoId: string, atividadeId: string) => {
    return registros.find(registro => 
      registro.alunoId === alunoId && 
      registro.atividadeId === atividadeId && 
      registro.data === dataChamadaOrganizada
    )
  }

  const handlePresencaOrganizadaChange = (alunoId: string, atividadeId: string, presente: boolean) => {
    setPresencasOrganizadas(prev => ({
      ...prev,
      [alunoId]: {
        ...prev[alunoId],
        [atividadeId]: presente
      }
    }))
  }

  const handleSalvarPresencaOrganizada = (alunoId: string, atividadeId: string) => {
    const presente = presencasOrganizadas[alunoId]?.[atividadeId] ?? false
    
    // Remove registro existente se houver
    const registrosFiltrados = registros.filter(registro => 
      !(registro.alunoId === alunoId && registro.atividadeId === atividadeId && registro.data === dataChamadaOrganizada)
    )
    
    // Adiciona novo registro
    const novoRegistro: RegistroPresenca = {
      id: `${atividadeId}-${alunoId}-${Date.now()}`,
      atividadeId,
      alunoId,
      presente,
      data: dataChamadaOrganizada,
      professorId: user.id
    }
    
    setRegistros([...registrosFiltrados, novoRegistro])
    
    // Se for atividade de participação, recalcular pontos
    const atividade = atividades.find((a: any) => a.id === atividadeId)
    if (atividade?.tipo === 'Participação') {
      const alunosIds = [alunoId]
      const novosRegistros = calcularResultadosAtividade(
        atividade,
        [...registrosFiltrados, novoRegistro],
        alunosIds
      )
      
      setResultadosParticipacao((currentResults: any[]) => {
        const resultadosFiltrados = currentResults.filter((r: any) => 
          !(r.atividadeId === atividadeId && r.alunoId === alunoId)
        )
        return [...resultadosFiltrados, ...novosRegistros]
      })
    }
    
    const aluno = alunos.find((a: any) => a.id === alunoId)
    const nomeAluno = aluno?.nome || 'Aluno'
    const dataFormatada = new Date(dataChamadaOrganizada).toLocaleDateString('pt-BR')
    
    toast.success(`Presença de ${nomeAluno} atualizada para ${dataFormatada}: ${presente ? 'Presente' : 'Ausente'}`)
    setEditandoAluno(null)
  }

  const handleDeletarRegistroOrganizado = (alunoId: string, atividadeId: string) => {
    setRegistros(registros.filter(registro => 
      !(registro.alunoId === alunoId && registro.atividadeId === atividadeId && registro.data === dataChamadaOrganizada)
    ))
    
    // Remover resultados de participação relacionados
    setResultadosParticipacao((currentResults: any[]) => 
      currentResults.filter((r: any) => 
        !(r.atividadeId === atividadeId && r.alunoId === alunoId)
      )
    )
    
    const aluno = alunos.find((a: any) => a.id === alunoId)
    const nomeAluno = aluno?.nome || 'Aluno'
    const dataFormatada = new Date(dataChamadaOrganizada).toLocaleDateString('pt-BR')
    
    toast.success(`Registro de ${nomeAluno} removido para ${dataFormatada}`)
  }

  const carregarPresencasOrganizadas = () => {
    const atividadesDaTurma = getAtividadesPorTurmaEEtapa()
    const alunosDaTurma = getAlunosDaTurmaOrganizada()
    
    const novasPresencas: Record<string, Record<string, boolean>> = {}
    
    alunosDaTurma.forEach(aluno => {
      novasPresencas[aluno.id] = {}
      atividadesDaTurma.forEach(atividade => {
        const registro = getRegistroExistente(aluno.id, atividade.id)
        novasPresencas[aluno.id][atividade.id] = registro?.presente ?? false
      })
    })
    
    setPresencasOrganizadas(novasPresencas)
  }

  const getAtividadesDisponiveis = () => {
    if (user.role === 'ADM') {
      return atividades
    }
    return atividades.filter((atividade: any) => atividade.professorId === user.id)
  }

  const getAlunosDaTurma = () => {
    if (!atividadeSelecionada) return []
    
    const atividade = atividades.find((a: any) => a.id === atividadeSelecionada)
    if (!atividade) return []
    
    return alunos.filter((aluno: any) => aluno.turmaId === atividade.turmaId)
  }

  const getRegistrosExistentes = () => {
    return registros.filter((registro) => 
      registro.atividadeId === atividadeSelecionada && 
      registro.data === dataChamada
    )
  }

  const handleAtividadeChange = (atividadeId: string) => {
    setAtividadeSelecionada(atividadeId)
    
    // Carregar presenças existentes para a data selecionada
    const registrosExistentes = registros.filter((registro) => 
      registro.atividadeId === atividadeId && 
      registro.data === dataChamada
    )
    
    const presencasExistentes: Record<string, boolean> = {}
    registrosExistentes.forEach((registro) => {
      presencasExistentes[registro.alunoId] = registro.presente
    })
    
    setPresencas(presencasExistentes)
  }

  const handleDataChange = (novaData: string) => {
    setDataChamada(novaData)
    
    // Recarregar presenças para nova data se atividade estiver selecionada
    if (atividadeSelecionada) {
      const registrosExistentes = registros.filter((registro) => 
        registro.atividadeId === atividadeSelecionada && 
        registro.data === novaData
      )
      
      const presencasExistentes: Record<string, boolean> = {}
      registrosExistentes.forEach((registro) => {
        presencasExistentes[registro.alunoId] = registro.presente
      })
      
      setPresencas(presencasExistentes)
    }
  }

  const handlePresencaChange = (alunoId: string, presente: boolean) => {
    setPresencas(prev => ({
      ...prev,
      [alunoId]: presente
    }))
  }

  const handleSelecionarTodosAlunos = (checked: boolean) => {
    const alunosDaTurma = getAlunosDaTurma()
    if (checked) {
      const idsAlunos = alunosDaTurma.map((aluno: any) => aluno.id)
      setAlunosSelecionados(idsAlunos)
    } else {
      setAlunosSelecionados([])
    }
  }

  const handleSelecionarAluno = (alunoId: string, checked: boolean) => {
    if (checked) {
      setAlunosSelecionados(prev => [...prev, alunoId])
    } else {
      setAlunosSelecionados(prev => prev.filter(id => id !== alunoId))
    }
  }

  const handleMarcarTodosPresentes = () => {
    const novasPresencas: Record<string, boolean> = {}
    alunosSelecionados.forEach(alunoId => {
      novasPresencas[alunoId] = true
    })
    setPresencas(prev => ({ ...prev, ...novasPresencas }))
    toast.success(`${alunosSelecionados.length} aluno(s) marcado(s) como presente(s)`)
  }

  const handleMarcarTodosAusentes = () => {
    const novasPresencas: Record<string, boolean> = {}
    alunosSelecionados.forEach(alunoId => {
      novasPresencas[alunoId] = false
    })
    setPresencas(prev => ({ ...prev, ...novasPresencas }))
    toast.success(`${alunosSelecionados.length} aluno(s) marcado(s) como ausente(s)`)
  }

  const handleChamadaAleatoria = () => {
    if (!atividadeSelecionada) {
      toast.error('Selecione uma atividade')
      return
    }
    
    const alunosDaTurma = getAlunosDaTurma()
    if (alunosDaTurma.length === 0) {
      toast.error('Nenhum aluno encontrado na turma')
      return
    }
    
    const alunosIds = alunosDaTurma.map((aluno: any) => aluno.id)
    const atividade = atividades.find((a: any) => a.id === atividadeSelecionada)
    const presencasAleatorias = selecionarAlunosAleatorios(alunosIds, atividade?.turmaId)
    
    setPresencas(presencasAleatorias)
    
    const quantidadePresentes = Object.values(presencasAleatorias).filter(Boolean).length
    const quantidadeAusentes = alunosDaTurma.length - quantidadePresentes
    const porcentagemPresentes = Math.round((quantidadePresentes / alunosDaTurma.length) * 100)
    
    toast.success(`Chamada aleatória gerada! ${quantidadePresentes} presentes (${porcentagemPresentes}%) e ${quantidadeAusentes} ausentes. Distribuição equilibrada aplicada.`)
  }

  const handleChamadaLote = () => {
    if (!turmaSelecionadaLote) {
      toast.error('Selecione uma turma')
      return
    }

    if (etapasSelecionadasLote.length === 0) {
      toast.error('Selecione pelo menos uma etapa')
      return
    }

    // Filtrar atividades da turma selecionada e etapas selecionadas
    const atividadesDaTurma = atividades.filter((atividade: any) => 
      atividade.turmaId === turmaSelecionadaLote &&
      etapasSelecionadasLote.includes(atividade.etapa) &&
      (user.role === 'ADM' || atividade.professorId === user.id)
    )

    console.log('Debug Chamada em Lote:', {
      turmaSelecionadaLote,
      etapasSelecionadas: etapasSelecionadasLote,
      totalAtividades: atividades.length,
      atividadesDaTurma: atividadesDaTurma.length,
      atividades: atividades.map((a: any) => ({ nome: a.nome, turmaId: a.turmaId, tipo: a.tipo, etapa: a.etapa }))
    })

    if (atividadesDaTurma.length === 0) {
      const turmaNome = turmas.find((t: any) => t.id === turmaSelecionadaLote)?.nome || 'turma selecionada'
      const etapasTexto = etapasSelecionadasLote.map(e => `Etapa ${e}`).join(', ')
      toast.error(`Nenhuma atividade encontrada para a ${turmaNome} nas ${etapasTexto}. Verifique se existem atividades cadastradas para esta turma e etapas.`)
      return
    }

    // Verificar se já existem registros e calcular pontos
    let totalRegistros = 0
    let pontosAtribuidos = 0
    
    atividadesDaTurma.forEach((atividade: any) => {
      const alunosDaTurmaAtividade = alunos.filter((aluno: any) => aluno.turmaId === atividade.turmaId)
      
      const novosRegistros: RegistroPresenca[] = alunosDaTurmaAtividade.map((aluno: any) => ({
        id: `${atividade.id}-${aluno.id}-${Date.now()}-lote`,
        atividadeId: atividade.id,
        alunoId: aluno.id,
        presente: true, // Por padrão marca todos como presentes na chamada em lote
        data: dataChamada,
        professorId: user.id
      }))

      setRegistros((currentRegistros) => {
        // Remove registros existentes desta atividade para a data atual
        const registrosFiltrados = currentRegistros.filter((registro) => 
          !(registro.atividadeId === atividade.id && registro.data === dataChamada)
        )
        return [...registrosFiltrados, ...novosRegistros]
      })

      // Se for atividade de participação, calcular pontos automaticamente
      if (atividade.tipo === 'Participação') {
        const alunosIds = alunosDaTurmaAtividade.map((aluno: any) => aluno.id)
        const novosResultados = calcularResultadosAtividade(
          atividade,
          novosRegistros,
          alunosIds
        )
        
        // Remover resultados antigos desta atividade e adicionar novos
        setResultadosParticipacao((currentResults: any[]) => {
          const resultadosFiltrados = currentResults.filter((r: any) => r.atividadeId !== atividade.id)
          return [...resultadosFiltrados, ...novosResultados]
        })
        
        pontosAtribuidos += novosResultados.length
      }

      totalRegistros += novosRegistros.length
    })

    setIsChamadaLoteOpen(false)
    setTurmaSelecionadaLote('')
    setEtapasSelecionadasLote([])
    
    const turmaNome = turmas.find((t: any) => t.id === turmaSelecionadaLote)?.nome || 'turma'
    const etapasTexto = etapasSelecionadasLote.map(e => `Etapa ${e}`).join(', ')
    
    if (pontosAtribuidos > 0) {
      toast.success(`Chamada em lote realizada! ${totalRegistros} registros criados e ${pontosAtribuidos} pontos de participação atribuídos para ${atividadesDaTurma.length} atividade(s) da ${turmaNome} (${etapasTexto})`)
    } else {
      toast.success(`Chamada em lote realizada! ${totalRegistros} registros criados para ${atividadesDaTurma.length} atividade(s) da ${turmaNome} (${etapasTexto})`)
    }
  }

  const handleChamadaAleatoriaEspecifica = () => {
    if (!turmaSelecionadaAleatoria || !etapaSelecionadaAleatoria || !atividadeSelecionadaAleatoria) {
      toast.error('Selecione turma, etapa e atividade')
      return
    }

    const atividade = atividades.find((a: any) => a.id === atividadeSelecionadaAleatoria)
    if (!atividade) {
      toast.error('Atividade não encontrada')
      return
    }

    const alunosDaTurma = alunos.filter((aluno: any) => aluno.turmaId === turmaSelecionadaAleatoria)
    if (alunosDaTurma.length === 0) {
      toast.error('Nenhum aluno encontrado na turma')
      return
    }

    // Gerar presença aleatória 80%
    const alunosIds = alunosDaTurma.map((aluno: any) => aluno.id)
    const presencasAleatorias = selecionarAlunosAleatorios(alunosIds, turmaSelecionadaAleatoria)

    // Criar registros
    const novosRegistros: RegistroPresenca[] = alunosDaTurma.map((aluno: any) => ({
      id: `${atividadeSelecionadaAleatoria}-${aluno.id}-${Date.now()}-aleatorio-especifico`,
      atividadeId: atividadeSelecionadaAleatoria,
      alunoId: aluno.id,
      presente: presencasAleatorias[aluno.id] || false,
      data: dataChamadaAleatoria,
      professorId: user.id
    }))

    // Remover registros existentes desta atividade para esta data
    const registrosFiltrados = registros.filter((registro) => 
      !(registro.atividadeId === atividadeSelecionadaAleatoria && registro.data === dataChamadaAleatoria)
    )

    setRegistros([...registrosFiltrados, ...novosRegistros])

    // Se for atividade de participação, calcular pontos
    if (atividade.tipo === 'Participação') {
      const novosResultados = calcularResultadosAtividade(
        atividade,
        novosRegistros,
        alunosIds
      )
      
      setResultadosParticipacao((currentResults: any[]) => {
        const resultadosFiltrados = currentResults.filter((r: any) => 
          !(r.atividadeId === atividadeSelecionadaAleatoria && r.data === dataChamadaAleatoria)
        )
        return [...resultadosFiltrados, ...novosResultados]
      })
    }

    const quantidadePresentes = Object.values(presencasAleatorias).filter(Boolean).length
    const porcentagemPresentes = Math.round((quantidadePresentes / alunosDaTurma.length) * 100)
    const dataFormatada = new Date(dataChamadaAleatoria).toLocaleDateString('pt-BR')
    
    setIsChamadaAleatoriaOpen(false)
    setTurmaSelecionadaAleatoria('')
    setEtapaSelecionadaAleatoria('')
    setAtividadeSelecionadaAleatoria('')
    
    toast.success(`Chamada aleatória 80% realizada para ${atividade.nome} em ${dataFormatada}! ${quantidadePresentes}/${alunosDaTurma.length} presentes (${porcentagemPresentes}%)`)
  }

  const handleChamadaLoteAleatoria = () => {
      toast.error('Selecione uma turma')
      return
    }

    if (etapasSelecionadasLote.length === 0) {
      toast.error('Selecione pelo menos uma etapa')
      return
    }

    // Filtrar atividades da turma selecionada e etapas selecionadas
    const atividadesDaTurma = atividades.filter((atividade: any) => 
      atividade.turmaId === turmaSelecionadaLote &&
      etapasSelecionadasLote.includes(atividade.etapa) &&
      (user.role === 'ADM' || atividade.professorId === user.id)
    )

    if (atividadesDaTurma.length === 0) {
      const turmaNome = turmas.find((t: any) => t.id === turmaSelecionadaLote)?.nome || 'turma selecionada'
      const etapasTexto = etapasSelecionadasLote.map(e => `Etapa ${e}`).join(', ')
      toast.error(`Nenhuma atividade encontrada para a ${turmaNome} nas ${etapasTexto}. Verifique se existem atividades cadastradas para esta turma e etapas.`)
      return
    }

    const alunosDaTurmaCompleta = alunos.filter((aluno: any) => aluno.turmaId === turmaSelecionadaLote)
    if (alunosDaTurmaCompleta.length === 0) {
      toast.error('Nenhum aluno encontrado na turma selecionada')
      return
    }

    // Gerar presença aleatória uma vez para toda a turma
    const alunosIds = alunosDaTurmaCompleta.map((aluno: any) => aluno.id)
    const presencasAleatorias = selecionarAlunosAleatorios(alunosIds, turmaSelecionadaLote)

    // Verificar se já existem registros e calcular pontos
    let totalRegistros = 0
    let pontosAtribuidos = 0
    
    atividadesDaTurma.forEach((atividade: any) => {
      const alunosDaTurmaAtividade = alunos.filter((aluno: any) => aluno.turmaId === atividade.turmaId)
      
      // Usar a presença aleatória gerada para toda a turma
      const novosRegistros: RegistroPresenca[] = alunosDaTurmaAtividade.map((aluno: any) => ({
        id: `${atividade.id}-${aluno.id}-${Date.now()}-lote-aleatorio`,
        atividadeId: atividade.id,
        alunoId: aluno.id,
        presente: presencasAleatorias[aluno.id] || false,
        data: dataChamada,
        professorId: user.id
      }))

      setRegistros((currentRegistros) => {
        // Remove registros existentes desta atividade para a data atual
        const registrosFiltrados = currentRegistros.filter((registro) => 
          !(registro.atividadeId === atividade.id && registro.data === dataChamada)
        )
        return [...registrosFiltrados, ...novosRegistros]
      })

      // Se for atividade de participação, calcular pontos automaticamente
      if (atividade.tipo === 'Participação') {
        const alunosIds = alunosDaTurmaAtividade.map((aluno: any) => aluno.id)
        const novosResultados = calcularResultadosAtividade(
          atividade,
          novosRegistros,
          alunosIds
        )
        
        // Remover resultados antigos desta atividade e adicionar novos
        setResultadosParticipacao((currentResults: any[]) => {
          const resultadosFiltrados = currentResults.filter((r: any) => r.atividadeId !== atividade.id)
          return [...resultadosFiltrados, ...novosResultados]
        })
        
        pontosAtribuidos += novosResultados.length
      }

      totalRegistros += novosRegistros.length
    })

    setIsChamadaLoteOpen(false)
    setTurmaSelecionadaLote('')
    setEtapasSelecionadasLote([])
    
    const turmaNome = turmas.find((t: any) => t.id === turmaSelecionadaLote)?.nome || 'turma'
    const etapasTexto = etapasSelecionadasLote.map(e => `Etapa ${e}`).join(', ')
    const quantidadePresentes = Object.values(presencasAleatorias).filter(Boolean).length
    const porcentagemPresentes = Math.round((quantidadePresentes / alunosDaTurmaCompleta.length) * 100)
    
    if (pontosAtribuidos > 0) {
      toast.success(`Chamada aleatória em lote realizada! ${totalRegistros} registros (${porcentagemPresentes}% presentes) e ${pontosAtribuidos} pontos atribuídos para ${atividadesDaTurma.length} atividade(s) da ${turmaNome} (${etapasTexto})`)
    } else {
      toast.success(`Chamada aleatória em lote realizada! ${totalRegistros} registros (${porcentagemPresentes}% presentes) para ${atividadesDaTurma.length} atividade(s) da ${turmaNome} (${etapasTexto})`)
    }
  }

  const handleSalvarChamada = async () => {
    if (!atividadeSelecionada) {
      toast.error('Selecione uma atividade')
      return
    }

    setSalvando(true)
    
    try {
      // Remover registros existentes desta atividade para esta data
      const registrosFiltrados = registros.filter((registro) => 
        !(registro.atividadeId === atividadeSelecionada && registro.data === dataChamada)
      )
      
      // Criar novos registros
      const alunosDaTurma = getAlunosDaTurma()
      const novosRegistros: RegistroPresenca[] = alunosDaTurma.map((aluno: any) => ({
        id: `${atividadeSelecionada}-${aluno.id}-${Date.now()}`,
        atividadeId: atividadeSelecionada,
        alunoId: aluno.id,
        presente: presencas[aluno.id] || false,
        data: dataChamada,
        professorId: user.id
      }))
      
      // Salvar todos os registros
      const todosRegistros = [...registrosFiltrados, ...novosRegistros]
      setRegistros(todosRegistros)
      
      // Se for atividade de participação, calcular pontuação automaticamente
      const atividadeAtual = atividades.find((a: any) => a.id === atividadeSelecionada)
      if (atividadeAtual?.tipo === 'Participação') {
        const alunosIds = alunosDaTurma.map((aluno: any) => aluno.id)
        const novosResultados = calcularResultadosAtividade(
          atividadeAtual,
          todosRegistros,
          alunosIds
        )
        
        // Remover resultados antigos desta atividade e adicionar novos
        setResultadosParticipacao((currentResults: any[]) => {
          const resultadosFiltrados = currentResults.filter((r: any) => r.atividadeId !== atividadeSelecionada)
          return [...resultadosFiltrados, ...novosResultados]
        })
        
        const alunosComPontos = novosResultados.filter((r: any) => r.pontosCalculados > 0).length
        const totalPresentes = Object.values(presencas).filter(Boolean).length
        const dataFormatada = new Date(dataChamada).toLocaleDateString('pt-BR')
        toast.success(`Chamada salva para ${dataFormatada}! ${totalPresentes}/${alunosDaTurma.length} presentes. ${alunosComPontos} aluno(s) receberam pontos de participação (Etapa ${atividadeAtual.etapa}).`)
      } else {
        const totalPresentes = Object.values(presencas).filter(Boolean).length
        const totalAlunos = alunosDaTurma.length
        const dataFormatada = new Date(dataChamada).toLocaleDateString('pt-BR')
        toast.success(`Chamada salva para ${dataFormatada}! ${totalPresentes}/${totalAlunos} alunos presentes (Etapa ${atividadeAtual?.etapa})`)
      }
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
    
    // Para atividades comuns, não calculamos pontos automáticos
    if (atividade.tipo === 'Comum') {
      return 'Manual'
    }
    
    // Para atividades de participação, calculamos baseado na presença atual
    const presente = presencas[alunoId] || false
    if (!presente) return 0
    
    // Calcular total de presenças do aluno nesta atividade (incluindo presença atual)
    const registrosAluno = registros.filter((registro) => 
      registro.alunoId === alunoId && registro.atividadeId === atividadeSelecionada
    )
    
    // Contar presenças existentes para outras datas + presença atual se marcada para a data atual
    const presencasExistentes = registrosAluno.filter(r => r.presente && r.data !== dataChamada).length
    const totalPresencas = presente ? presencasExistentes + 1 : presencasExistentes
    
    // Simular cálculo para mostrar preview
    try {
      const resultado = calcularPontuacaoParticipacao(atividade, [
        ...registrosAluno,
        ...(presente ? [{
          id: 'temp',
          atividadeId: atividadeSelecionada,
          alunoId,
          presente: true,
          data: dataChamada,
          professorId: user.id
        }] : [])
      ])
      return resultado.pontosCalculados
    } catch (error) {
      // Fallback para cálculo simples
      const porcentagemPresenca = totalPresencas / atividade.quantidadeAulas
      const pontos = Math.round((atividade.pontosMaximos * porcentagemPresenca) * 100) / 100
      return Math.min(pontos, atividade.pontosMaximos)
    }
  }

  const getChamadasRealizadas = () => {
    return registros.reduce((acc: any[], registro) => {
      const atividade = atividades.find((a: any) => a.id === registro.atividadeId)
      const aluno = alunos.find((a: any) => a.id === registro.alunoId)
      
      if (atividade && aluno) {
        // Verificar se o usuário tem permissão para ver esta chamada
        if (user.role === 'ADM' || atividade.professorId === user.id) {
          const existingIndex = acc.findIndex(item => 
            item.atividadeId === registro.atividadeId && item.data === registro.data
          )
          
          if (existingIndex >= 0) {
            acc[existingIndex].registros.push({
              ...registro,
              nomeAluno: aluno.nome
            })
          } else {
            acc.push({
              atividadeId: registro.atividadeId,
              nomeAtividade: atividade.nome,
              turmaNome: atividade.turmaNome,
              etapa: atividade.etapa,
              tipoAtividade: atividade.tipo,
              data: registro.data,
              registros: [{
                ...registro,
                nomeAluno: aluno.nome
              }]
            })
          }
        }
      }
      
      return acc
    }, [])
  }

  const handleDeletarChamada = (atividadeId: string, data: string) => {
    setRegistros((currentRegistros) => {
      const registrosFiltrados = currentRegistros.filter(registro => 
        !(registro.atividadeId === atividadeId && registro.data === data)
      )
      
      // Também remover resultados de participação relacionados
      setResultadosParticipacao((currentResults: any[]) => 
        currentResults.filter((r: any) => r.atividadeId !== atividadeId)
      )
      
      return registrosFiltrados
    })
    
    toast.success('Chamada deletada com sucesso')
  }

  const handleDeletarTodasChamadas = (turmaId: string) => {
    const atividadesDaTurma = atividades.filter((a: any) => a.turmaId === turmaId)
    const atividadeIds = atividadesDaTurma.map((a: any) => a.id)
    
    setRegistros((currentRegistros) => {
      const registrosFiltrados = currentRegistros.filter(registro => 
        !atividadeIds.includes(registro.atividadeId)
      )
      
      // Também remover resultados de participação relacionados
      setResultadosParticipacao((currentResults: any[]) => 
        currentResults.filter((r: any) => !atividadeIds.includes(r.atividadeId))
      )
      
      return registrosFiltrados
    })
    
    toast.success('Todas as chamadas da turma foram deletadas')
  }

  const handleExportarChamadas = () => {
    try {
      const chamadasRealizadas = getChamadasRealizadas()
      if (chamadasRealizadas.length === 0) {
        toast.error('Nenhuma chamada encontrada para exportar')
        return
      }
      
      const registrosParaExportar = chamadasRealizadas.flatMap((chamada: any) => 
        chamada.registros.map((registro: any) => ({
          ...registro,
          atividadeId: chamada.atividadeId
        }))
      )
      
      ExcelExporter.exportAttendanceData(
        registrosParaExportar,
        alunos,
        atividades,
        turmas,
        professores,
        `chamadas_${user.role.toLowerCase()}_${new Date().toISOString().split('T')[0]}`
      )
      
      toast.success('Chamadas exportadas com sucesso!')
    } catch (error) {
      toast.error('Erro ao exportar chamadas')
    }
  }

  const atividadesDisponiveis = getAtividadesDisponiveis()
  const alunosDaTurma = getAlunosDaTurma()
  const atividadeAtual = atividades.find((a: any) => a.id === atividadeSelecionada)
  const jaTemRegistros = getRegistrosExistentes().length > 0
  const todosAlunosSelecionados = alunosDaTurma.length > 0 && alunosDaTurma.every((aluno: any) => alunosSelecionados.includes(aluno.id))
  const chamadasRealizadas = getChamadasRealizadas()

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Lançamento de Chamada</h1>
          <div className="flex items-center gap-3 mt-2">
            <p className="text-muted-foreground">Registre a presença dos alunos nas atividades - Use "Chamada 80% Específica" para controle detalhado</p>
            <div className="flex items-center gap-2 px-3 py-1 bg-blue-50 border border-blue-200 rounded-lg">
              <Calendar className="h-4 w-4 text-blue-600" />
              <span className="text-sm font-medium text-blue-700 capitalize">{dataAtual}</span>
            </div>
          </div>
          
          {Object.keys(historicoAusencias).length > 0 && (
            <div className="mt-3 p-3 bg-orange-50 border border-orange-200 rounded-lg">
              <div className="flex items-center gap-2 mb-1">
                <Shuffle className="h-4 w-4 text-orange-600" />
                <span className="text-sm font-medium text-orange-700">Sistema de Distribuição Equilibrada Ativo</span>
              </div>
              <p className="text-xs text-orange-600">
                O sistema está monitorando as ausências para garantir distribuição justa entre os alunos. 
                {Object.keys(historicoAusencias).length} aluno(s) já têm registro de ausências aleatórias.
                Use a "Chamada 80% Específica" para controle preciso por atividade.
              </p>
            </div>
          )}
        </div>
        
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleExportarChamadas}>
            <FileSpreadsheet className="mr-2 h-4 w-4" />
            Exportar Excel
          </Button>
          
          <Dialog open={isHistoricoOpen} onOpenChange={setIsHistoricoOpen}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <History className="mr-2 h-4 w-4" />
                Ver Chamadas
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Histórico de Chamadas Realizadas</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                {chamadasRealizadas.length === 0 ? (
                  <div className="text-center py-8">
                    <Clock className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">Nenhuma chamada realizada ainda</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {chamadasRealizadas.map((chamada, index) => {
                      const presentes = chamada.registros.filter((r: any) => r.presente).length
                      const total = chamada.registros.length
                      
                      return (
                        <Card key={index}>
                          <CardHeader className="pb-3">
                            <div className="flex items-center justify-between">
                              <div>
                                <CardTitle className="text-base">{chamada.nomeAtividade}</CardTitle>
                                <div className="flex items-center gap-2 mt-1">
                                  <Badge variant="outline">{chamada.turmaNome}</Badge>
                                  <Badge variant="default" className="bg-blue-100 text-blue-700 hover:bg-blue-200">
                                    Etapa {chamada.etapa}
                                  </Badge>
                                  <Badge variant="secondary">{chamada.tipoAtividade}</Badge>
                                  <Badge variant="secondary">
                                    {new Date(chamada.data).toLocaleDateString('pt-BR')}
                                  </Badge>
                                  <Badge variant={presentes === total ? 'default' : 'secondary'}>
                                    {presentes}/{total} presentes
                                  </Badge>
                                </div>
                              </div>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleDeletarChamada(chamada.atividadeId, chamada.data)}
                                className="text-destructive hover:text-destructive"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </CardHeader>
                          <CardContent className="pt-0">
                            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 text-sm">
                              {chamada.registros.map((registro: any) => (
                                <div
                                  key={registro.id}
                                  className={`flex items-center gap-2 p-2 rounded border ${
                                    registro.presente 
                                      ? 'bg-green-50 border-green-200 text-green-700' 
                                      : 'bg-red-50 border-red-200 text-red-700'
                                  }`}
                                >
                                  {registro.presente ? (
                                    <CheckCircle className="h-3 w-3" />
                                  ) : (
                                    <XCircle className="h-3 w-3" />
                                  )}
                                  <span className="text-xs truncate">{registro.nomeAluno}</span>
                                </div>
                              ))}
                            </div>
                          </CardContent>
                        </Card>
                      )
                    })}
                  </div>
                )}
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Tabs defaultValue="atividade" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="atividade" className="flex items-center gap-2">
            <CheckSquare className="h-4 w-4" />
            Chamada por Atividade
          </TabsTrigger>
          <TabsTrigger value="organizada" className="flex items-center gap-2">
            <SquaresFour className="h-4 w-4" />
            Visualização Organizada
          </TabsTrigger>
        </TabsList>

        <TabsContent value="atividade" className="space-y-6 mt-6">
          <div className="flex gap-2">
            <Dialog open={isChamadaLoteOpen} onOpenChange={setIsChamadaLoteOpen}>
              <DialogTrigger asChild>
                <Button variant="outline">
                  <Zap className="mr-2 h-4 w-4" />
                  Chamada em Lote
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Chamada em Lote por Turma</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium">Selecione a turma:</label>
                    <Select value={turmaSelecionadaLote} onValueChange={setTurmaSelecionadaLote}>
                      <SelectTrigger>
                        <SelectValue placeholder="Escolha uma turma" />
                      </SelectTrigger>
                      <SelectContent>
                        {(() => {
                          // Filtrar turmas que têm atividades do usuário
                          const turmasComAtividades = turmas.filter((turma: any) => {
                            return atividades.some((atividade: any) => 
                              atividade.turmaId === turma.id &&
                              (user.role === 'ADM' || atividade.professorId === user.id)
                            )
                          })
                          
                          return turmasComAtividades.map((turma: any) => (
                            <SelectItem key={turma.id} value={turma.id}>
                              {turma.nome}
                            </SelectItem>
                          ))
                        })()}
                      </SelectContent>
                    </Select>
                  </div>

                  {turmaSelecionadaLote && (
                    <div>
                      <label className="text-sm font-medium mb-2 block">Selecione as etapas:</label>
                      <div className="space-y-2">
                        {(() => {
                          // Obter etapas disponíveis para a turma selecionada
                          const etapasDisponiveis = [...new Set(
                            atividades
                              .filter((atividade: any) => 
                                atividade.turmaId === turmaSelecionadaLote &&
                                (user.role === 'ADM' || atividade.professorId === user.id)
                              )
                              .map((atividade: any) => atividade.etapa)
                          )].sort((a, b) => a - b)

                          if (etapasDisponiveis.length === 0) {
                            return (
                              <p className="text-sm text-red-600">
                                Nenhuma etapa disponível para esta turma
                              </p>
                            )
                          }

                          return etapasDisponiveis.map((etapa: number) => (
                            <label key={etapa} className="flex items-center gap-2 cursor-pointer">
                              <Checkbox
                                checked={etapasSelecionadasLote.includes(etapa)}
                                onCheckedChange={(checked) => {
                                  if (checked) {
                                    setEtapasSelecionadasLote(prev => [...prev, etapa].sort((a, b) => a - b))
                                  } else {
                                    setEtapasSelecionadasLote(prev => prev.filter(e => e !== etapa))
                                  }
                                }}
                              />
                              <span className="text-sm">Etapa {etapa}</span>
                              <Badge variant="outline" className="text-xs">
                                {atividades.filter((a: any) => 
                                  a.turmaId === turmaSelecionadaLote && 
                                  a.etapa === etapa &&
                                  (user.role === 'ADM' || a.professorId === user.id)
                                ).length} atividades
                              </Badge>
                            </label>
                          ))
                        })()}
                      </div>
                    </div>
                  )}
                  
                  {turmaSelecionadaLote && etapasSelecionadasLote.length > 0 && (
                    <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                      <div className="flex items-center gap-2 mb-2">
                        <Users className="h-4 w-4 text-blue-600" />
                        <span className="text-sm font-medium text-blue-700">Atividades Encontradas</span>
                      </div>
                      <div className="space-y-2">
                        {(() => {
                          const atividadesTurma = atividades.filter((atividade: any) => 
                            atividade.turmaId === turmaSelecionadaLote &&
                            etapasSelecionadasLote.includes(atividade.etapa) &&
                            (user.role === 'ADM' || atividade.professorId === user.id)
                          )
                          const turmaNome = turmas.find((t: any) => t.id === turmaSelecionadaLote)?.nome
                          const etapasTexto = etapasSelecionadasLote.map(e => `Etapa ${e}`).join(', ')
                          
                          if (atividadesTurma.length === 0) {
                            return (
                              <p className="text-sm text-red-600">
                                Nenhuma atividade encontrada na {turmaNome} para as etapas selecionadas
                              </p>
                            )
                          }
                          
                          return (
                            <>
                              <p className="text-sm text-blue-600">
                                <strong>{atividadesTurma.length} atividade(s)</strong> serão processadas na {turmaNome} ({etapasTexto})
                              </p>
                              <div className="text-xs text-blue-500 space-y-1">
                                {atividadesTurma.map((atividade: any) => (
                                  <div key={atividade.id} className="flex items-center justify-between">
                                    <span>• {atividade.nome}</span>
                                    <div className="flex gap-1">
                                      <Badge variant="outline" className="text-xs">
                                        Etapa {atividade.etapa}
                                      </Badge>
                                      <Badge variant="secondary" className="text-xs">
                                        {atividade.tipo}
                                      </Badge>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </>
                          )
                        })()}
                      </div>
                    </div>
                  )}
                  
                  <div className="p-4 bg-muted rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <Zap className="h-4 w-4 text-blue-600" />
                      <span className="text-sm font-medium">Opções de Chamada Automática</span>
                    </div>
                    <div className="space-y-2 text-sm text-muted-foreground">
                      <p>
                        <strong>Chamada Normal:</strong> Marca todos os alunos como presentes nas atividades selecionadas.
                      </p>
                      <p>
                        <strong>Chamada Aleatória 80%:</strong> Distribui automaticamente 80% dos alunos como presentes, 
                        evitando que os mesmos alunos sempre faltem (distribuição equilibrada).
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => {
                      setIsChamadaLoteOpen(false)
                      setTurmaSelecionadaLote('')
                      setEtapasSelecionadasLote([])
                    }}>
                      Cancelar
                    </Button>
                    <Button 
                      onClick={handleChamadaLoteAleatoria}
                      disabled={!turmaSelecionadaLote || etapasSelecionadasLote.length === 0}
                      variant="secondary"
                    >
                      <Shuffle className="mr-2 h-4 w-4" />
                      Lote Aleatório 80%
                    </Button>
                    <Button 
                      onClick={handleChamadaLote}
                      disabled={!turmaSelecionadaLote || etapasSelecionadasLote.length === 0}
                    >
                      Executar Chamada em Lote
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>

            <Dialog open={isChamadaAleatoriaOpen} onOpenChange={setIsChamadaAleatoriaOpen}>
              <DialogTrigger asChild>
                <Button variant="secondary">
                  <Shuffle className="mr-2 h-4 w-4" />
                  Chamada 80% Específica
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Chamada Aleatória 80% - Específica</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium">Selecione a turma:</label>
                      <Select value={turmaSelecionadaAleatoria} onValueChange={(value) => {
                        setTurmaSelecionadaAleatoria(value)
                        setEtapaSelecionadaAleatoria('')
                        setAtividadeSelecionadaAleatoria('')
                      }}>
                        <SelectTrigger>
                          <SelectValue placeholder="Escolha uma turma" />
                        </SelectTrigger>
                        <SelectContent>
                          {turmas.filter((turma: any) => {
                            return atividades.some((atividade: any) => 
                              atividade.turmaId === turma.id &&
                              (user.role === 'ADM' || atividade.professorId === user.id)
                            )
                          }).map((turma: any) => (
                            <SelectItem key={turma.id} value={turma.id}>
                              {turma.nome}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <label className="text-sm font-medium">Selecione a etapa:</label>
                      <Select 
                        value={etapaSelecionadaAleatoria} 
                        onValueChange={(value) => {
                          setEtapaSelecionadaAleatoria(value)
                          setAtividadeSelecionadaAleatoria('')
                        }}
                        disabled={!turmaSelecionadaAleatoria}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Escolha uma etapa" />
                        </SelectTrigger>
                        <SelectContent>
                          {(() => {
                            if (!turmaSelecionadaAleatoria) return []
                            
                            const etapasDisponiveis = [...new Set(
                              atividades
                                .filter((atividade: any) => 
                                  atividade.turmaId === turmaSelecionadaAleatoria &&
                                  (user.role === 'ADM' || atividade.professorId === user.id)
                                )
                                .map((atividade: any) => atividade.etapa)
                            )].sort((a, b) => a - b)

                            return etapasDisponiveis.map((etapa: number) => (
                              <SelectItem key={etapa} value={etapa.toString()}>
                                Etapa {etapa}
                              </SelectItem>
                            ))
                          })()}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-medium">Selecione a atividade:</label>
                    <Select 
                      value={atividadeSelecionadaAleatoria} 
                      onValueChange={setAtividadeSelecionadaAleatoria}
                      disabled={!etapaSelecionadaAleatoria}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Escolha uma atividade" />
                      </SelectTrigger>
                      <SelectContent>
                        {(() => {
                          if (!turmaSelecionadaAleatoria || !etapaSelecionadaAleatoria) return []
                          
                          const atividadesDisponiveis = atividades.filter((atividade: any) => 
                            atividade.turmaId === turmaSelecionadaAleatoria &&
                            atividade.etapa === parseInt(etapaSelecionadaAleatoria) &&
                            (user.role === 'ADM' || atividade.professorId === user.id)
                          )

                          return atividadesDisponiveis.map((atividade: any) => (
                            <SelectItem key={atividade.id} value={atividade.id}>
                              <div className="flex items-center gap-2">
                                <span>{atividade.nome}</span>
                                <Badge variant="secondary" className="text-xs">
                                  {atividade.tipo}
                                </Badge>
                              </div>
                            </SelectItem>
                          ))
                        })()}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="text-sm font-medium">Data da chamada:</label>
                    <Input
                      type="date"
                      value={dataChamadaAleatoria}
                      onChange={(e) => setDataChamadaAleatoria(e.target.value)}
                      className="w-full"
                    />
                  </div>

                  {turmaSelecionadaAleatoria && etapaSelecionadaAleatoria && atividadeSelecionadaAleatoria && (
                    <div className="p-3 bg-orange-50 border border-orange-200 rounded-lg">
                      <div className="flex items-center gap-2 mb-2">
                        <Shuffle className="h-4 w-4 text-orange-600" />
                        <span className="text-sm font-medium text-orange-700">Resumo da Chamada</span>
                      </div>
                      <div className="space-y-1 text-sm text-orange-600">
                        {(() => {
                          const turma = turmas.find((t: any) => t.id === turmaSelecionadaAleatoria)
                          const atividade = atividades.find((a: any) => a.id === atividadeSelecionadaAleatoria)
                          const totalAlunos = alunos.filter((a: any) => a.turmaId === turmaSelecionadaAleatoria).length
                          const dataFormatada = new Date(dataChamadaAleatoria).toLocaleDateString('pt-BR')
                          
                          return (
                            <>
                              <p><strong>Turma:</strong> {turma?.nome}</p>
                              <p><strong>Etapa:</strong> {etapaSelecionadaAleatoria}</p>
                              <p><strong>Atividade:</strong> {atividade?.nome} ({atividade?.tipo})</p>
                              <p><strong>Data:</strong> {dataFormatada}</p>
                              <p><strong>Alunos:</strong> {totalAlunos} (aproximadamente {Math.ceil(totalAlunos * 0.8)} presentes)</p>
                            </>
                          )
                        })()}
                      </div>
                    </div>
                  )}
                  
                  <div className="p-4 bg-muted rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <Shuffle className="h-4 w-4 text-orange-600" />
                      <span className="text-sm font-medium">Como funciona a Chamada 80%</span>
                    </div>
                    <div className="space-y-2 text-sm text-muted-foreground">
                      <p>
                        • <strong>80% dos alunos</strong> serão marcados como presentes automaticamente
                      </p>
                      <p>
                        • <strong>Distribuição equilibrada:</strong> evita que os mesmos alunos sempre faltem
                      </p>
                      <p>
                        • <strong>Histórico inteligente:</strong> prioriza alunos que tiveram menos ausências
                      </p>
                      <p>
                        • <strong>Uma atividade por vez:</strong> permite controle preciso sobre período e etapa
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => {
                      setIsChamadaAleatoriaOpen(false)
                      setTurmaSelecionadaAleatoria('')
                      setEtapaSelecionadaAleatoria('')
                      setAtividadeSelecionadaAleatoria('')
                    }}>
                      Cancelar
                    </Button>
                    <Button 
                      onClick={handleChamadaAleatoriaEspecifica}
                      disabled={!turmaSelecionadaAleatoria || !etapaSelecionadaAleatoria || !atividadeSelecionadaAleatoria}
                      variant="secondary"
                    >
                      <Shuffle className="mr-2 h-4 w-4" />
                      Gerar Chamada 80%
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>

            {atividadeSelecionada && (
              <>
                <Button onClick={handleChamadaAleatoria} variant="secondary">
                  <Shuffle className="mr-2 h-4 w-4" />
                  Chamada Aleatória 80%
                </Button>
                <Button onClick={handleSalvarChamada} disabled={salvando}>
                  <Save className="mr-2 h-4 w-4" />
                  {salvando ? 'Salvando...' : 'Salvar Chamada'}
                </Button>
              </>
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
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="atividade-select" className="text-sm font-medium">
                      Selecionar Atividade
                    </Label>
                    <Select value={atividadeSelecionada} onValueChange={handleAtividadeChange}>
                      <SelectTrigger id="atividade-select">
                        <SelectValue placeholder="Selecione uma atividade para lançar a chamada" />
                      </SelectTrigger>
                      <SelectContent>
                        {atividadesDisponiveis.map((atividade: any) => (
                          <SelectItem key={atividade.id} value={atividade.id || `atividade-${atividade.nome}`}>
                            <div className="flex items-center gap-2">
                              <span>{atividade.nome}</span>
                              <Badge variant="outline">{atividade.turmaNome}</Badge>
                              <Badge variant="secondary">{atividade.tipo}</Badge>
                              <Badge variant="default" className="bg-blue-100 text-blue-700 hover:bg-blue-200">
                                Etapa {atividade.etapa}
                              </Badge>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <Label htmlFor="data-chamada" className="text-sm font-medium">
                      Data da Chamada
                    </Label>
                    <Input
                      id="data-chamada"
                      type="date"
                      value={dataChamada}
                      onChange={(e) => handleDataChange(e.target.value)}
                      className="w-full"
                    />
                  </div>
                </div>
              </div>
              
              {atividadeAtual && (
                <div className="mt-4 p-4 bg-muted rounded-lg">
                  <div className="grid grid-cols-2 md:grid-cols-6 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">Turma:</span>
                      <p className="font-medium">{atividadeAtual.turmaNome}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Etapa:</span>
                      <p className="font-medium text-blue-700">Etapa {atividadeAtual.etapa}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Período:</span>
                      <p className="font-medium">
                        {new Date(atividadeAtual.dataInicio).toLocaleDateString('pt-BR')} - {new Date(atividadeAtual.dataFim).toLocaleDateString('pt-BR')}
                      </p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Dia da semana:</span>
                      <p className="font-medium">{atividadeAtual.diaSemana}s</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Total de aulas:</span>
                      <p className="font-medium">{atividadeAtual.quantidadeAulas}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Pontos máximos:</span>
                      <p className="font-medium">{atividadeAtual.pontosMaximos}</p>
                    </div>
                  </div>
                  {atividadeAtual.tipo === 'Participação' && (
                    <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded text-sm text-blue-700">
                      <strong>Atividade de Participação:</strong> Os pontos serão calculados automaticamente baseados na frequência de presença do aluno.
                    </div>
                  )}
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
                  <div className="flex items-center gap-2">
                    {jaTemRegistros && (
                      <Badge variant="outline" className="text-xs">
                        <Clock className="h-3 w-3 mr-1" />
                        Já registrado para {new Date(dataChamada).toLocaleDateString('pt-BR')}
                      </Badge>
                    )}
                    {alunosSelecionados.length > 0 && (
                      <Badge variant="secondary" className="text-xs">
                        {alunosSelecionados.length} selecionado(s)
                      </Badge>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {/* Controles de seleção múltipla */}
                <div className="mb-4 p-3 bg-muted rounded-lg">
                  <div className="flex items-center justify-between mb-3">
                    <label className="flex items-center gap-3 cursor-pointer">
                      <Checkbox
                        checked={todosAlunosSelecionados}
                        onCheckedChange={handleSelecionarTodosAlunos}
                        className="h-4 w-4"
                      />
                      <span className="text-sm text-muted-foreground">
                        Selecionar todos ({alunosDaTurma.length} alunos)
                      </span>
                    </label>
                    
                    {alunosSelecionados.length > 0 && (
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleMarcarTodosPresentes}
                        >
                          <CheckCircle className="h-4 w-4 mr-1" />
                          Marcar Presentes
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleMarcarTodosAusentes}
                        >
                          <XCircle className="h-4 w-4 mr-1" />
                          Marcar Ausentes
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            const alunosIds = alunosSelecionados
                            const presencasAleatorias = selecionarAlunosAleatorios(alunosIds)
                            const novasPresencas: Record<string, boolean> = {}
                            alunosSelecionados.forEach(alunoId => {
                              novasPresencas[alunoId] = presencasAleatorias[alunoId]
                            })
                            setPresencas(prev => ({ ...prev, ...novasPresencas }))
                            const presentes = Object.values(presencasAleatorias).filter(Boolean).length
                            toast.success(`${alunosSelecionados.length} alunos processados: ${presentes} presentes (80% aproximadamente)`)
                          }}
                        >
                          <Shuffle className="h-4 w-4 mr-1" />
                          80% Aleatório
                        </Button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-3">
                  {alunosDaTurma.map((aluno: any) => {
                    const presente = presencas[aluno.id] || false
                    const pontos = calcularPontuacao(aluno.id)
                    const alunoSelecionado = alunosSelecionados.includes(aluno.id)
                    
                    return (
                      <div
                        key={aluno.id}
                        className={`flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-muted/50 transition-colors ${
                          alunoSelecionado ? 'ring-2 ring-primary' : ''
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <Checkbox
                            checked={alunoSelecionado}
                            onCheckedChange={(checked) => 
                              handleSelecionarAluno(aluno.id, checked as boolean)
                            }
                            className="h-4 w-4"
                          />
                          <Checkbox
                            checked={presente}
                            onCheckedChange={(checked) => 
                              handlePresencaChange(aluno.id, checked as boolean)
                            }
                            className="h-4 w-4"
                          />
                          <div>
                            <p className="font-medium">{aluno.nome}</p>
                            {aluno.email && (
                              <p className="text-sm text-muted-foreground">{aluno.email}</p>
                            )}
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          {atividadeAtual?.tipo === 'Participação' && typeof pontos === 'number' && (
                            <Badge variant="outline" className="text-xs">
                              {pontos} pts
                            </Badge>
                          )}
                          {atividadeAtual?.tipo === 'Comum' && (
                            <Badge variant="secondary" className="text-xs">
                              Pontos manuais
                            </Badge>
                          )}
                          {historicoAusencias[aluno.id] && (
                            <Badge variant="outline" className="text-xs bg-orange-50 text-orange-700 border-orange-200">
                              {historicoAusencias[aluno.id]} faltas aleat.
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
                  <div className="flex justify-between items-center mb-3">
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
                  
                  {atividadeAtual?.tipo === 'Participação' && (
                    <div className="pt-3 border-t border-border">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Calculator className="h-4 w-4 text-blue-600" />
                          <span className="text-sm font-medium text-blue-700">Pontuação Automática:</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setHistoricoAusencias({})
                              toast.success('Histórico de ausências aleatórias resetado')
                            }}
                            className="text-xs"
                          >
                            <Shuffle className="h-3 w-3 mr-1" />
                            Reset Histórico
                          </Button>
                          <div className="text-sm text-blue-600">
                            <strong>
                              {Object.values(presencas).filter(Boolean).length > 0 && 
                                `${alunosDaTurma.filter((aluno: any) => {
                                  const pontos = calcularPontuacao(aluno.id)
                                  return typeof pontos === 'number' && pontos > 0
                                }).length} alunos receberão pontos`
                              }
                            </strong>
                          </div>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Os pontos são calculados automaticamente baseados na frequência de presença. 
                        O sistema aleatório distribui as ausências equilibradamente entre todos os alunos.
                      </p>
                    </div>
                  )}
                  
                  {atividadeAtual?.tipo !== 'Participação' && Object.keys(historicoAusencias).length > 0 && (
                    <div className="pt-3 border-t border-border">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Shuffle className="h-4 w-4 text-orange-600" />
                          <span className="text-sm font-medium text-orange-700">Sistema Aleatório:</span>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setHistoricoAusencias({})
                            toast.success('Histórico de ausências aleatórias resetado')
                          }}
                          className="text-xs"
                        >
                          <Shuffle className="h-3 w-3 mr-1" />
                          Reset Histórico
                        </Button>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        O sistema aleatório distribui as ausências equilibradamente, evitando que os mesmos alunos sempre faltem.
                      </p>
                    </div>
                  )}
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
        </TabsContent>

        <TabsContent value="organizada" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <SquaresFour className="h-5 w-5" />
                Visualização Organizada por Turma e Etapa
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="turma-organizada" className="text-sm font-medium">
                      Selecionar Turma
                    </Label>
                    <Select value={turmaSelecionadaOrganizada} onValueChange={(value) => {
                      setTurmaSelecionadaOrganizada(value)
                      setEtapaSelecionadaOrganizada('')
                    }}>
                      <SelectTrigger id="turma-organizada">
                        <SelectValue placeholder="Selecione uma turma" />
                      </SelectTrigger>
                      <SelectContent>
                        {(() => {
                          const turmasComAtividades = turmas.filter((turma: any) => {
                            return atividades.some((atividade: any) => 
                              atividade.turmaId === turma.id &&
                              (user.role === 'ADM' || atividade.professorId === user.id)
                            )
                          })
                          
                          return turmasComAtividades.map((turma: any) => (
                            <SelectItem key={turma.id} value={turma.id}>
                              {turma.nome}
                            </SelectItem>
                          ))
                        })()}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <Label htmlFor="etapa-organizada" className="text-sm font-medium">
                      Selecionar Etapa
                    </Label>
                    <Select 
                      value={etapaSelecionadaOrganizada} 
                      onValueChange={(value) => {
                        setEtapaSelecionadaOrganizada(value)
                        setTimeout(carregarPresencasOrganizadas, 100)
                      }}
                      disabled={!turmaSelecionadaOrganizada}
                    >
                      <SelectTrigger id="etapa-organizada">
                        <SelectValue placeholder="Selecione uma etapa" />
                      </SelectTrigger>
                      <SelectContent>
                        {(() => {
                          if (!turmaSelecionadaOrganizada) return []
                          
                          const etapasDisponiveis = [...new Set(
                            atividades
                              .filter((atividade: any) => 
                                atividade.turmaId === turmaSelecionadaOrganizada &&
                                (user.role === 'ADM' || atividade.professorId === user.id)
                              )
                              .map((atividade: any) => atividade.etapa)
                          )].sort((a, b) => a - b)

                          return etapasDisponiveis.map((etapa: number) => (
                            <SelectItem key={etapa} value={etapa.toString()}>
                              Etapa {etapa}
                            </SelectItem>
                          ))
                        })()}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <Label htmlFor="data-organizada" className="text-sm font-medium">
                      Data da Chamada
                    </Label>
                    <Input
                      id="data-organizada"
                      type="date"
                      value={dataChamadaOrganizada}
                      onChange={(e) => {
                        setDataChamadaOrganizada(e.target.value)
                        setTimeout(carregarPresencasOrganizadas, 100)
                      }}
                      className="w-full"
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {turmaSelecionadaOrganizada && etapaSelecionadaOrganizada && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    Alunos da {turmas.find((t: any) => t.id === turmaSelecionadaOrganizada)?.nome} - Etapa {etapaSelecionadaOrganizada}
                  </CardTitle>
                  <Badge variant="outline">
                    {new Date(dataChamadaOrganizada).toLocaleDateString('pt-BR')}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                {(() => {
                  const atividadesDaTurma = getAtividadesPorTurmaEEtapa()
                  const alunosDaTurma = getAlunosDaTurmaOrganizada()
                  
                  if (atividadesDaTurma.length === 0) {
                    return (
                      <div className="text-center py-8">
                        <SquaresFour className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                        <p className="text-muted-foreground">
                          Nenhuma atividade encontrada para esta turma e etapa
                        </p>
                      </div>
                    )
                  }
                  
                  if (alunosDaTurma.length === 0) {
                    return (
                      <div className="text-center py-8">
                        <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                        <p className="text-muted-foreground">
                          Nenhum aluno encontrado nesta turma
                        </p>
                      </div>
                    )
                  }
                  
                  return (
                    <div className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {atividadesDaTurma.map((atividade: any) => (
                          <Card key={atividade.id} className="border-2">
                            <CardHeader className="pb-3">
                              <div className="flex items-center justify-between">
                                <CardTitle className="text-sm">{atividade.nome}</CardTitle>
                                <div className="flex gap-1">
                                  <Badge variant="secondary" className="text-xs">
                                    {atividade.tipo}
                                  </Badge>
                                  <Badge variant="default" className="text-xs bg-blue-100 text-blue-700">
                                    Etapa {atividade.etapa}
                                  </Badge>
                                </div>
                              </div>
                            </CardHeader>
                            <CardContent className="pt-0">
                              <div className="space-y-2 max-h-64 overflow-y-auto">
                                {alunosDaTurma.map((aluno: any) => {
                                  const registroExistente = getRegistroExistente(aluno.id, atividade.id)
                                  const presente = presencasOrganizadas[aluno.id]?.[atividade.id] ?? registroExistente?.presente ?? false
                                  const editando = editandoAluno?.alunoId === aluno.id && editandoAluno?.atividadeId === atividade.id
                                  
                                  return (
                                    <div
                                      key={`${aluno.id}-${atividade.id}`}
                                      className={`flex items-center justify-between p-2 rounded border ${
                                        presente ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'
                                      } ${editando ? 'ring-2 ring-primary' : ''}`}
                                    >
                                      <div className="flex items-center gap-2 flex-1 min-w-0">
                                        {editando ? (
                                          <Checkbox
                                            checked={presente}
                                            onCheckedChange={(checked) => 
                                              handlePresencaOrganizadaChange(aluno.id, atividade.id, checked as boolean)
                                            }
                                            className="h-4 w-4"
                                          />
                                        ) : (
                                          presente ? (
                                            <CheckCircle className="h-4 w-4 text-green-600" />
                                          ) : (
                                            <XCircle className="h-4 w-4 text-red-600" />
                                          )
                                        )}
                                        <span className="text-xs truncate">{aluno.nome}</span>
                                      </div>
                                      
                                      <div className="flex items-center gap-1">
                                        {editando ? (
                                          <>
                                            <Button
                                              size="sm"
                                              variant="outline"
                                              onClick={() => handleSalvarPresencaOrganizada(aluno.id, atividade.id)}
                                              className="h-6 w-6 p-0"
                                            >
                                              <Save className="h-3 w-3" />
                                            </Button>
                                            <Button
                                              size="sm"
                                              variant="outline"
                                              onClick={() => setEditandoAluno(null)}
                                              className="h-6 w-6 p-0"
                                            >
                                              <XCircle className="h-3 w-3" />
                                            </Button>
                                          </>
                                        ) : (
                                          <>
                                            <Button
                                              size="sm"
                                              variant="outline"
                                              onClick={() => {
                                                setEditandoAluno({ alunoId: aluno.id, atividadeId: atividade.id })
                                                setPresencasOrganizadas(prev => ({
                                                  ...prev,
                                                  [aluno.id]: {
                                                    ...prev[aluno.id],
                                                    [atividade.id]: presente
                                                  }
                                                }))
                                              }}
                                              className="h-6 w-6 p-0"
                                            >
                                              <Edit className="h-3 w-3" />
                                            </Button>
                                            {registroExistente && (
                                              <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => handleDeletarRegistroOrganizado(aluno.id, atividade.id)}
                                                className="h-6 w-6 p-0 text-destructive hover:text-destructive"
                                              >
                                                <Trash className="h-3 w-3" />
                                              </Button>
                                            )}
                                          </>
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
                    </div>
                  )
                })()}
              </CardContent>
            </Card>
          )}

          {!turmaSelecionadaOrganizada && (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-8">
                <SquaresFour className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground text-center">
                  Selecione uma turma e etapa para visualizar os alunos organizadamente
                </p>
                <p className="text-sm text-muted-foreground mt-2">
                  Você poderá marcar presença/ausência diretamente para cada aluno em cada atividade
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}