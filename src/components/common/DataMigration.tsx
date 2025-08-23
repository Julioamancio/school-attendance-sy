import { useKV } from '@github/spark/hooks'
import { useEffect } from 'react'
import { toast } from 'sonner'

const kv = window?.spark?.kv

interface LegacyTurma {
  id: string
  nome: string
  serie?: string
  turno?: string
  professor?: string
  ano?: number
  cor?: string
  totalAlunos?: number
  etapa?: number
}

interface NewTurma {
  id: string
  nome: string
  etapa: number
  turno: 'matutino' | 'vespertino' | 'noturno'
  totalAlunos: number
}

interface LegacyAluno {
  id: string
  nome: string
  turma?: string
  turmaId?: string
  matricula?: string
  email?: string
}

interface NewAluno {
  id: string
  nome: string
  turmaId: string
}

interface LegacyAtividade {
  id: string
  nome: string
  tipo?: 'COMUM' | 'PARTICIPACAO' | 'comum' | 'participacao'
  turma?: string
  turmaId?: string
  etapa?: number
  pontos?: number
  pontosTotais?: number
  dataInicial?: string
  dataFinal?: string
  dataInicio?: string
  dataFim?: string
  diasSemana?: string[]
  diaSemana?: string
  aulasPrevisas?: number
  quantidadeAulas?: number
}

interface NewAtividade {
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

interface LegacyProfessor {
  id: string
  nome: string
  email: string
  disciplina?: string
  turmasVinculadas?: string[]
  telefone?: string
  createdAt?: string
}

interface NewProfessor {
  id: string
  nome: string
  email: string
  turmasVinculadas: string[]
}

interface LegacyRegistroChamada {
  id: string
  alunoId: string
  atividadeId: string
  turmaId: string
  data: string
  presente: boolean
  pontosGanhos?: number
  etapa?: number
}

interface NewRegistroChamada {
  id: string
  alunoId: string
  atividadeId: string
  turmaId: string
  data: string
  presente: boolean
  pontosGanhos: number
  etapa: number
}

export function DataMigration() {
  const [turmas, setTurmas] = useKV<NewTurma[]>('turmas', [])
  const [alunos, setAlunos] = useKV<NewAluno[]>('alunos', [])
  const [atividades, setAtividades] = useKV<NewAtividade[]>('atividades', [])
  const [professores, setProfessores] = useKV<NewProfessor[]>('professores', [])
  const [registrosChamada, setRegistrosChamada] = useKV<NewRegistroChamada[]>('chamadas', [])

  // Também migrar de registros_chamada para chamadas se necessário
  const [, setChamadasLegacy] = useKV<NewRegistroChamada[]>('registros_chamada', [])

  const normalizeTurno = (turno: string): 'matutino' | 'vespertino' | 'noturno' => {
    const turnoLower = turno.toLowerCase()
    if (turnoLower.includes('manhã') || turnoLower.includes('matutino')) return 'matutino'
    if (turnoLower.includes('tarde') || turnoLower.includes('vespertino')) return 'vespertino'
    if (turnoLower.includes('noite') || turnoLower.includes('noturno')) return 'noturno'
    return 'matutino' // padrão
  }

  const migrateTurmas = async () => {
    if (!kv) {
      console.warn('KV storage unavailable')
      return
    }
    try {
      const legacyTurmas = await kv.get<LegacyTurma[]>('turmas')
      if (!legacyTurmas || legacyTurmas.length === 0) return

      let needsMigration = false
      const migratedTurmas: NewTurma[] = legacyTurmas.map(turma => {
        const migrated: NewTurma = {
          id: turma.id,
          nome: turma.nome,
          etapa: turma.etapa || 1,
          turno: normalizeTurno(turma.turno || 'matutino'),
          totalAlunos: turma.totalAlunos || 0
        }

        // Verificar se precisa de migração
        if (!turma.etapa || !['matutino', 'vespertino', 'noturno'].includes(turma.turno as any)) {
          needsMigration = true
        }

        return migrated
      })

      if (needsMigration) {
        await setTurmas(migratedTurmas)
        console.log('Turmas migradas com sucesso')
      }
    } catch (error) {
      console.error('Erro na migração de turmas:', error)
    }
  }

  const migrateAlunos = async () => {
    if (!kv) {
      console.warn('KV storage unavailable')
      return
    }
    try {
      const legacyAlunos = await kv.get<LegacyAluno[]>('alunos')
      if (!legacyAlunos || legacyAlunos.length === 0) return

      let needsMigration = false
      const migratedAlunos: NewAluno[] = legacyAlunos.map(aluno => {
        const migrated: NewAluno = {
          id: aluno.id,
          nome: aluno.nome,
          turmaId: aluno.turmaId || aluno.turma || ''
        }

        // Verificar se precisa de migração
        if (aluno.turma && !aluno.turmaId) {
          needsMigration = true
        }

        return migrated
      }).filter(aluno => aluno.turmaId) // Remover alunos sem turma

      if (needsMigration && migratedAlunos.length > 0) {
        await setAlunos(migratedAlunos)
        console.log('Alunos migrados com sucesso')
      }
    } catch (error) {
      console.error('Erro na migração de alunos:', error)
    }
  }

  const migrateAtividades = async () => {
    if (!kv) {
      console.warn('KV storage unavailable')
      return
    }
    try {
      const legacyAtividades = await kv.get<LegacyAtividade[]>('atividades')
      if (!legacyAtividades || legacyAtividades.length === 0) return

      let needsMigration = false
      const migratedAtividades: NewAtividade[] = legacyAtividades.map(atividade => {
        const tipo = atividade.tipo?.toLowerCase() === 'participacao' || atividade.tipo === 'PARTICIPACAO' 
          ? 'participacao' 
          : 'comum'

        const migrated: NewAtividade = {
          id: atividade.id,
          nome: atividade.nome,
          tipo,
          pontosTotais: atividade.pontosTotais || atividade.pontos || 0,
          etapa: atividade.etapa || 1,
          turmaId: atividade.turmaId || atividade.turma || '',
          quantidadeAulas: atividade.quantidadeAulas || atividade.aulasPrevisas,
          diaSemana: atividade.diaSemana || (atividade.diasSemana?.[0]),
          dataInicio: atividade.dataInicio || atividade.dataInicial,
          dataFim: atividade.dataFim || atividade.dataFinal
        }

        // Verificar se precisa de migração
        if (atividade.turma && !atividade.turmaId || 
            atividade.pontos && !atividade.pontosTotais ||
            atividade.tipo !== tipo) {
          needsMigration = true
        }

        return migrated
      }).filter(atividade => atividade.turmaId) // Remover atividades sem turma

      if (needsMigration && migratedAtividades.length > 0) {
        await setAtividades(migratedAtividades)
        console.log('Atividades migradas com sucesso')
      }
    } catch (error) {
      console.error('Erro na migração de atividades:', error)
    }
  }

  const migrateProfessores = async () => {
    if (!kv) {
      console.warn('KV storage unavailable')
      return
    }
    try {
      const legacyProfessores = await kv.get<LegacyProfessor[]>('professores')
      if (!legacyProfessores || legacyProfessores.length === 0) return

      const migratedProfessores: NewProfessor[] = legacyProfessores.map(professor => ({
        id: professor.id,
        nome: professor.nome,
        email: professor.email,
        turmasVinculadas: professor.turmasVinculadas || []
      }))

      await setProfessores(migratedProfessores)
      console.log('Professores migrados com sucesso')
    } catch (error) {
      console.error('Erro na migração de professores:', error)
    }
  }

  const migrateRegistrosChamada = async () => {
    if (!kv) {
      console.warn('KV storage unavailable')
      return
    }
    try {
      // Primeiro, tentar migrar de registros_chamada para chamadas
      const legacyRegistros = await kv.get<LegacyRegistroChamada[]>('registros_chamada')
      if (legacyRegistros && legacyRegistros.length > 0) {
        const migratedRegistros: NewRegistroChamada[] = legacyRegistros.map(registro => ({
          id: registro.id,
          alunoId: registro.alunoId,
          atividadeId: registro.atividadeId,
          turmaId: registro.turmaId,
          data: registro.data,
          presente: registro.presente,
          pontosGanhos: registro.pontosGanhos || 0,
          etapa: registro.etapa || 1
        }))

        await setRegistrosChamada(migratedRegistros)
        // Limpar a chave antiga após migração
        await kv.delete('registros_chamada')
        console.log('Registros de chamada migrados de registros_chamada para chamadas')
      }

      // Verificar se há dados duplicados ou inconsistentes
      const chamadasAtuais = await kv.get<NewRegistroChamada[]>('chamadas')
      if (chamadasAtuais && chamadasAtuais.length > 0) {
        // Remover duplicatas baseado em ID
        const chamadasUnicas = chamadasAtuais.filter((chamada, index, self) => 
          index === self.findIndex(c => c.id === chamada.id)
        )

        // Validar e corrigir dados incompletos
        const chamadasValidas = chamadasUnicas.filter(chamada => 
          chamada.id && chamada.alunoId && chamada.atividadeId && chamada.turmaId && chamada.data
        ).map(chamada => ({
          ...chamada,
          pontosGanhos: chamada.pontosGanhos || 0,
          etapa: chamada.etapa || 1
        }))

        if (chamadasValidas.length !== chamadasAtuais.length) {
          await setRegistrosChamada(chamadasValidas)
          console.log(`${chamadasAtuais.length - chamadasValidas.length} registros inválidos removidos`)
        }
      }
    } catch (error) {
      console.error('Erro na migração de registros de chamada:', error)
    }
  }

  useEffect(() => {
    const runMigration = async () => {
      try {
        await migrateTurmas()
        await migrateAlunos()
        await migrateAtividades()
        await migrateProfessores()
        await migrateRegistrosChamada()
        
        console.log('Migração de dados concluída')
      } catch (error) {
        console.error('Erro na migração geral:', error)
      }
    }

    // Executar migração apenas uma vez por sessão
    const migrationKey = 'migration_completed_v2'
    const migrationCompleted = sessionStorage.getItem(migrationKey)
    
    if (!migrationCompleted) {
      runMigration().then(() => {
        sessionStorage.setItem(migrationKey, 'true')
      })
    }
  }, [])

  return null // Este componente não renderiza nada
}
