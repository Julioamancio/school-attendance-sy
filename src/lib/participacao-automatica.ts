// Sistema de cálculo automático de pontuação por participação baseado em presença

export interface RegistroPresenca {
  id: string
  atividadeId: string
  alunoId: string
  presente: boolean
  data: string
  professorId: string
}

export interface Atividade {
  id: string
  nome: string
  tipo: 'Comum' | 'Participação'
  turmaId: string
  pontosMaximos: number
  quantidadeAulas: number
  etapa: '1' | '2' | '3'
  dataInicio: string
  dataFim: string
  diaSemana: string
}

export interface ResultadoParticipacao {
  alunoId: string
  atividadeId: string
  totalPresencas: number
  totalAulas: number
  porcentagemPresenca: number
  pontosCalculados: number
  pontosMaximos: number
  ultimaAtualizacao: string
}

/**
 * Calcula a pontuação automática para atividades de participação
 * baseada na frequência de presença do aluno
 */
export function calcularPontuacaoParticipacao(
  atividade: Atividade,
  registrosAluno: RegistroPresenca[]
): ResultadoParticipacao {
  if (atividade.tipo !== 'Participação') {
    throw new Error('Esta função só deve ser usada para atividades de participação')
  }

  // Contar presenças do aluno nesta atividade
  const presencasAluno = registrosAluno.filter(r => 
    r.atividadeId === atividade.id && r.presente
  ).length

  // Calcular porcentagem de presença baseada no total de aulas programadas
  const porcentagemPresenca = atividade.quantidadeAulas > 0 
    ? (presencasAluno / atividade.quantidadeAulas) * 100 
    : 0

  // Calcular pontos proporcionalmente à presença
  const pontosCalculados = Math.min(
    Math.round((atividade.pontosMaximos * (presencasAluno / atividade.quantidadeAulas)) * 100) / 100,
    atividade.pontosMaximos
  )

  return {
    alunoId: registrosAluno[0]?.alunoId || '',
    atividadeId: atividade.id,
    totalPresencas: presencasAluno,
    totalAulas: atividade.quantidadeAulas,
    porcentagemPresenca: Math.round(porcentagemPresenca * 100) / 100,
    pontosCalculados: isNaN(pontosCalculados) ? 0 : pontosCalculados,
    pontosMaximos: atividade.pontosMaximos,
    ultimaAtualizacao: new Date().toISOString()
  }
}

/**
 * Calcula resultados para todos os alunos de uma atividade de participação
 */
export function calcularResultadosAtividade(
  atividade: Atividade,
  todosRegistros: RegistroPresenca[],
  alunosIds: string[]
): ResultadoParticipacao[] {
  if (atividade.tipo !== 'Participação') {
    return []
  }

  return alunosIds.map(alunoId => {
    const registrosAluno = todosRegistros.filter(r => 
      r.alunoId === alunoId && r.atividadeId === atividade.id
    )

    return calcularPontuacaoParticipacao(atividade, registrosAluno)
  })
}

/**
 * Gera relatório completo de participação por etapa
 */
export function gerarRelatorioParticipacaoPorEtapa(
  atividades: Atividade[],
  registros: RegistroPresenca[],
  alunos: any[],
  etapa: '1' | '2' | '3'
) {
  const atividadesParticipacao = atividades.filter(a => 
    a.tipo === 'Participação' && a.etapa === etapa
  )

  const relatorio = atividadesParticipacao.map(atividade => {
    const alunosDaTurma = alunos.filter(aluno => aluno.turmaId === atividade.turmaId)
    const resultados = calcularResultadosAtividade(
      atividade,
      registros,
      alunosDaTurma.map(a => a.id)
    )

    const estatisticas = {
      mediaPresenca: resultados.length > 0 
        ? resultados.reduce((acc, r) => acc + r.porcentagemPresenca, 0) / resultados.length
        : 0,
      mediaPontos: resultados.length > 0
        ? resultados.reduce((acc, r) => acc + r.pontosCalculados, 0) / resultados.length
        : 0,
      maiorNota: resultados.length > 0 
        ? Math.max(...resultados.map(r => r.pontosCalculados))
        : 0,
      menorNota: resultados.length > 0
        ? Math.min(...resultados.map(r => r.pontosCalculados))
        : 0,
      totalAlunos: resultados.length
    }

    return {
      atividade,
      resultados: resultados.map(r => ({
        ...r,
        alunoNome: alunos.find(a => a.id === r.alunoId)?.nome || 'Aluno não encontrado'
      })),
      estatisticas
    }
  })

  return relatorio
}

/**
 * Verifica se uma atividade precisa ter sua pontuação recalculada
 * baseado em mudanças nas presenças
 */
export function verificarNecessidadeRecalculo(
  atividade: Atividade,
  ultimaAtualizacao: string,
  registros: RegistroPresenca[]
): boolean {
  if (atividade.tipo !== 'Participação') {
    return false
  }

  // Verificar se há registros mais recentes que a última atualização
  const ultimaData = new Date(ultimaAtualizacao)
  const registrosRecentes = registros.filter(r => 
    r.atividadeId === atividade.id && new Date(r.data) > ultimaData
  )

  return registrosRecentes.length > 0
}

/**
 * Calcula a projeção de pontos finais baseado na presença atual
 * e no calendário restante da atividade
 */
export function calcularProjecaoPontos(
  atividade: Atividade,
  presencasAtuais: number,
  dataAtual: Date = new Date()
): {
  pontosAtuais: number
  projecaoFinal: number
  percentualConcluido: number
  aulasRestantes: number
} {
  if (atividade.tipo !== 'Participação') {
    throw new Error('Projeção só disponível para atividades de participação')
  }

  const dataInicio = new Date(atividade.dataInicio)
  const dataFim = new Date(atividade.dataFim)
  const duracaoTotal = dataFim.getTime() - dataInicio.getTime()
  const tempoDecorrido = Math.max(0, dataAtual.getTime() - dataInicio.getTime())
  const percentualConcluido = Math.min(100, (tempoDecorrido / duracaoTotal) * 100)

  const aulasDecorridas = Math.floor((atividade.quantidadeAulas * percentualConcluido) / 100)
  const aulasRestantes = Math.max(0, atividade.quantidadeAulas - aulasDecorridas)

  const porcentagemPresencaAtual = aulasDecorridas > 0 
    ? (presencasAtuais / aulasDecorridas) * 100 
    : 0

  const pontosAtuais = Math.round(
    (atividade.pontosMaximos * (presencasAtuais / atividade.quantidadeAulas)) * 100
  ) / 100

  // Projeção assumindo que o aluno manterá a mesma taxa de presença
  const presencasProjetadas = presencasAtuais + (aulasRestantes * (porcentagemPresencaAtual / 100))
  const projecaoFinal = Math.min(
    Math.round((atividade.pontosMaximos * (presencasProjetadas / atividade.quantidadeAulas)) * 100) / 100,
    atividade.pontosMaximos
  )

  return {
    pontosAtuais,
    projecaoFinal,
    percentualConcluido: Math.round(percentualConcluido * 100) / 100,
    aulasRestantes
  }
}