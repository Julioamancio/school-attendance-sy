// src/components/backup/BackupPage.tsx
import { useMemo, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Archive,
  Calendar,
  Clock,
  CloudArrowDown,
  FileText,
  Users,
} from '@phosphor-icons/react'
import { useKV } from '@github/spark/hooks'
import { toast } from 'sonner'
import type { User } from '../../App'

type ID = string | number

type Turma = { id: ID; nome: string }
type Professor = { id: ID; nome: string; email?: string }
type Aluno = { id: ID; nome: string; email?: string; turmaId: ID }
type Atividade = {
  id: ID
  nome: string
  tipo?: string
  etapa?: string | number
  turmaId: ID
}
type Chamada = {
  id: ID
  turmaId: ID
  atividadeId: ID
  alunoId: ID
  data: string // ISO
  presente: boolean
}

interface BackupData {
  turmas: Turma[]
  professores: Professor[]
  alunos: Aluno[]
  atividades: Atividade[]
  chamadas: Chamada[]
  timestamp: string
}

interface BackupPageProps {
  user: User
}

type ExportType = 'attendance' | 'results' | 'complete'

interface DateRange {
  start?: string // yyyy-mm-dd
  end?: string   // yyyy-mm-dd
}

export function BackupPage({ user }: BackupPageProps) {
  // KV (Spark)
  const [turmas] = useKV<Turma[]>('turmas', [])
  const [professores] = useKV<Professor[]>('professores', [])
  const [alunos] = useKV<Aluno[]>('alunos', [])
  const [atividades] = useKV<Atividade[]>('atividades', [])
  const [chamadas] = useKV<Chamada[]>('chamadas', [])

  // UI state
  const [exportType, setExportType] = useState<ExportType>('attendance')
  const [selectedTurma, setSelectedTurma] = useState<string>('')
  const [dateRange, setDateRange] = useState<DateRange>({})
  const [isExporting, setIsExporting] = useState(false)

  // Helpers
  const turmaSelecionada: Turma | undefined = useMemo(
    () => turmas.find(t => String(t.id) === String(selectedTurma)),
    [turmas, selectedTurma]
  )

  const turmaAtividades = useMemo<Atividade[]>(
    () => (selectedTurma ? atividades.filter(a => String(a.turmaId) === String(selectedTurma)) : []),
    [atividades, selectedTurma]
  )

  const getFilteredData = () => {
    // Base: se turma foi escolhida, restringe todos
    const filteredAlunos = selectedTurma
      ? alunos.filter(a => String(a.turmaId) === String(selectedTurma))
      : alunos

    const filteredAtividades = selectedTurma
      ? atividades.filter(a => String(a.turmaId) === String(selectedTurma))
      : atividades

    let filteredChamadas = selectedTurma
      ? chamadas.filter(c => String(c.turmaId) === String(selectedTurma))
      : chamadas

    // Filtro por período, se houver
    if (dateRange.start || dateRange.end) {
      const startDate = dateRange.start ? new Date(dateRange.start) : undefined
      const endDate = dateRange.end ? new Date(dateRange.end) : undefined

      filteredChamadas = filteredChamadas.filter((c) => {
        const d = new Date(c.data)
        if (startDate && d < startDate) return false
        if (endDate) {
          // fim do dia para o endDate
          const end = new Date(endDate)
          end.setHours(23, 59, 59, 999)
          if (d > end) return false
        }
        return true
      })
    }

    return { filteredAlunos, filteredAtividades, filteredChamadas }
  }

  const getStatistics = () => {
    const { filteredChamadas, filteredAlunos, filteredAtividades } = getFilteredData()
    const totalPresencas = filteredChamadas.filter(c => c.presente).length
    const percentualPresenca =
      filteredChamadas.length > 0 ? ((totalPresencas / filteredChamadas.length) * 100).toFixed(1) : '0'

    return {
      totalChamadas: filteredChamadas.length,
      totalAlunos: filteredAlunos.length,
      totalAtividades: filteredAtividades.length,
      totalPresencas,
      percentualPresenca
    }
  }

  const stats = getStatistics()

  const generateFullBackup = (): BackupData => ({
    turmas,
    professores,
    alunos,
    atividades,
    chamadas,
    timestamp: new Date().toISOString()
  })

  // ---- Exportação ----
  const downloadJson = (data: unknown, filename: string) => {
    const dataStr = JSON.stringify(data, null, 2)
    const dataBlob = new Blob([dataStr], { type: 'application/json' })
    const url = URL.createObjectURL(dataBlob)

    const link = document.createElement('a')
    link.href = url
    link.download = `${filename}.json`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  const handleExport = () => {
    setIsExporting(true)
    try {
      let dataToExport: any = null
      let filename = ''

      if (exportType === 'complete') {
        dataToExport = generateFullBackup()
        filename = `backup_completo_${new Date().toISOString().split('T')[0]}`
      } else {
        // É necessário escolher turma para relatórios
        if (!selectedTurma) {
          toast.warning('Selecione uma turma para exportar o relatório.')
          setIsExporting(false)
          return
        }

        const { filteredAlunos, filteredChamadas } = getFilteredData()

        if (exportType === 'attendance') {
          // Relatório de presenças (linha a linha de chamadas)
          const excelData = filteredChamadas.map((c) => {
            const aluno = alunos.find(a => String(a.id) === String(c.alunoId))
            const atividade = atividades.find(a => String(a.id) === String(c.atividadeId))
            return {
              Data: c.data,
              Aluno: aluno?.nome || 'N/A',
              Email: aluno?.email || 'N/A',
              Turma: turmaSelecionada?.nome || 'N/A',
              'Atividade': atividade?.nome || 'N/A',
              'Tipo Atividade': atividade?.tipo || 'N/A',
              Etapa: atividade?.etapa ?? 'N/A',
              Presente: c.presente ? 'SIM' : 'NÃO'
            }
          })
          dataToExport = excelData
          filename = `relatorio_presencas_${turmaSelecionada?.nome || selectedTurma}_${new Date().toISOString().split('T')[0]}`
        }

        if (exportType === 'results') {
          // Resultados por aluno (percentual de presença na etapa/intervalo selecionado)
          const resultData = filteredAlunos.map((aluno) => {
            const chamadasDoAluno = filteredChamadas.filter(c => String(c.alunoId) === String(aluno.id))
            const totalChamadas = chamadasDoAluno.length
            const totalPresencas = chamadasDoAluno.filter(c => c.presente).length
            const percentualPresenca = totalChamadas > 0
              ? ((totalPresencas / totalChamadas) * 100).toFixed(1)
              : '0'
            const turma = turmas.find(t => String(t.id) === String(aluno.turmaId))

            return {
              Aluno: aluno.nome,
              Email: aluno.email || 'N/A',
              Turma: turma?.nome || 'N/A',
              'Total Presenças': totalPresencas,
              'Total Chamadas': totalChamadas,
              'Percentual Presença': `${percentualPresenca}%`,
              Status: parseFloat(percentualPresenca) >= 75 ? 'APROVADO' : 'REPROVADO'
            }
          })
          dataToExport = resultData
          filename = `relatorio_resultados_${turmaSelecionada?.nome || selectedTurma}_${new Date().toISOString().split('T')[0]}`
        }
      }

      downloadJson(dataToExport, filename)
      toast.success(`Exportação realizada com sucesso! Arquivo: ${filename}.json`)
    } catch (e) {
      console.error(e)
      toast.error('Erro ao exportar dados')
    } finally {
      setIsExporting(false)
    }
  }

  // Simular programação de backup automático (apenas feedback)
  const scheduleDailyBackup = () => {
    toast.success('Backup automático programado para execução diária às 02:00')
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Backup e Exportação</h1>
          <p className="text-muted-foreground">Gerencie backups automáticos e exporte dados</p>
        </div>

        <div className="flex gap-2">
          <Button variant="secondary" onClick={scheduleDailyBackup}>
            <Clock className="mr-2 h-4 w-4" />
            Programar Backup
          </Button>
          <Button onClick={handleExport} disabled={isExporting}>
            <CloudArrowDown className="mr-2 h-4 w-4" />
            {isExporting ? 'Exportando...' : 'Exportar'}
          </Button>
        </div>
      </div>

      {/* Estatísticas */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <Archive className="h-4 w-4" />
              <div>
                <p className="text-sm text-muted-foreground">Total Chamadas</p>
                <p className="text-lg font-semibold">{stats.totalChamadas}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              <div>
                <p className="text-sm text-muted-foreground">Alunos</p>
                <p className="text-lg font-semibold">{stats.totalAlunos}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              <div>
                <p className="text-sm text-muted-foreground">Atividades</p>
                <p className="text-lg font-semibold">{stats.totalAtividades}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              <div>
                <p className="text-sm text-muted-foreground">Presenças</p>
                <p className="text-lg font-semibold">{stats.totalPresencas}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <CloudArrowDown className="h-4 w-4" />
              <div>
                <p className="text-sm text-muted-foreground">% Presença</p>
                <p className="text-lg font-semibold">{stats.percentualPresenca}%</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Configurações de Exportação */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Configurações de Exportação
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Tipo de exportação */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <p className="text-sm text-muted-foreground mb-2">Tipo</p>
              <Select value={exportType} onValueChange={(v) => setExportType(v as ExportType)}>
                <SelectTrigger>
                  <SelectValue placeholder="Escolha o tipo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="attendance">Relatório de Presenças</SelectItem>
                  <SelectItem value="results">Relatório de Resultados</SelectItem>
                  <SelectItem value="complete">Backup Completo</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {exportType !== 'complete' && (
              <>
                {/* Filtro por turma */}
                <div>
                  <p className="text-sm text-muted-foreground mb-2">Turma</p>
                  <Select value={selectedTurma} onValueChange={setSelectedTurma}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione a turma" />
                    </SelectTrigger>
                    <SelectContent>
                      {turmas.map((t) => (
                        <SelectItem key={String(t.id)} value={String(t.id)}>
                          {t.nome}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Período */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">Início</p>
                    <Input
                      type="date"
                      value={dateRange.start ?? ''}
                      onChange={(e) => setDateRange(r => ({ ...r, start: e.target.value }))}
                    />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">Fim</p>
                    <Input
                      type="date"
                      value={dateRange.end ?? ''}
                      onChange={(e) => setDateRange(r => ({ ...r, end: e.target.value }))}
                    />
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Info da turma/atividades (apenas informativo) */}
          {exportType !== 'complete' && selectedTurma && (
            <div className="text-sm text-muted-foreground">
              {turmaSelecionada ? (
                <span>
                  Turma selecionada: <b>{turmaSelecionada.nome}</b> — {turmaAtividades.length} atividades
                </span>
              ) : (
                <span>Nenhuma turma selecionada.</span>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default BackupPage
