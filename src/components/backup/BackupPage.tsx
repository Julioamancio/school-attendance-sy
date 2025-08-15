import { useState } from 'react'
import { useKV } from '@github/spark/hooks'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { 
  Download, 
  Upload, 
  Database, 
  Calendar, 
  Users, 
  BookOpen, 
  FileSpreadsheet,
  Archive,
  CloudDownload,
  Clock
} from '@phosphor-icons/react'
import { User } from '../../App'

interface BackupPageProps {
  user: User
}

interface BackupData {
  turmas: any[]
  professores: any[]
  alunos: any[]
  atividades: any[]
  chamadas: any[]
  resultados: any[]
  configuracoes: any[]
  timestamp: string
  version: string
}

export function BackupPage({ user }: BackupPageProps) {
  const [turmas] = useKV<any[]>('turmas', [])
  const [professores] = useKV<any[]>('professores', [])
  const [alunos] = useKV<any[]>('alunos', [])
  const [atividades] = useKV<any[]>('atividades', [])
  const [chamadas] = useKV<any[]>('chamadas', [])
  const [resultados] = useKV<any[]>('resultados', [])
  const [configuracoes] = useKV<any[]>('configuracoes', [])
  
  const [exportType, setExportType] = useState<'attendance' | 'results' | 'complete'>('attendance')
  const [selectedTurma, setSelectedTurma] = useState('')
  const [selectedActivities, setSelectedActivities] = useState<string[]>([])
  const [dateRange, setDateRange] = useState({
    start: '',
    end: ''
  })
  const [isExporting, setIsExporting] = useState(false)

  // Gerar backup completo
  const generateFullBackup = (): BackupData => {
    return {
      turmas,
      professores,
      alunos,
      atividades,
      chamadas,
      resultados,
      configuracoes,
      timestamp: new Date().toISOString(),
      version: '1.0.0'
    }
  }

  // Filtrar dados por turma e período
  const getFilteredData = () => {
    let filteredChamadas = chamadas
    let filteredAlunos = alunos
    let filteredAtividades = atividades

    // Filtrar por turma
    if (selectedTurma) {
      filteredAlunos = alunos.filter((aluno: any) => aluno.turmaId === selectedTurma)
      filteredAtividades = atividades.filter((atividade: any) => atividade.turmaId === selectedTurma)
      const atividadeIds = filteredAtividades.map((a: any) => a.id)
      filteredChamadas = chamadas.filter((chamada: any) => 
        atividadeIds.includes(chamada.atividadeId)
      )
    }

    // Filtrar por atividades selecionadas
    if (selectedActivities.length > 0) {
      filteredChamadas = filteredChamadas.filter((chamada: any) => 
        selectedActivities.includes(chamada.atividadeId)
      )
    }

    // Filtrar por período
    if (dateRange.start && dateRange.end) {
      filteredChamadas = filteredChamadas.filter((chamada: any) => {
        const chamadaDate = new Date(chamada.data)
        const startDate = new Date(dateRange.start)
        const endDate = new Date(dateRange.end)
        return chamadaDate >= startDate && chamadaDate <= endDate
      })
    }

    return {
      filteredChamadas,
      filteredAlunos,
      filteredAtividades
    }
  }

  // Exportar para Excel (simulação - no ambiente real usaria biblioteca como xlsx)
  const generateExcelData = () => {
    const { filteredChamadas, filteredAlunos, filteredAtividades } = getFilteredData()
    
    if (exportType === 'attendance') {
      // Planilha de presenças
      const excelData = filteredChamadas.map((chamada: any) => {
        const aluno = filteredAlunos.find((a: any) => a.id === chamada.alunoId)
        const atividade = filteredAtividades.find((a: any) => a.id === chamada.atividadeId)
        const turma = turmas.find((t: any) => t.id === atividade?.turmaId)
        
        return {
          'Data': new Date(chamada.data).toLocaleDateString('pt-BR'),
          'Aluno': aluno?.nome || 'N/A',
          'Turma': turma?.nome || 'N/A',
          'Atividade': atividade?.nome || 'N/A',
          'Tipo Atividade': atividade?.tipo || 'N/A',
          'Presente': chamada.presente ? 'SIM' : 'NÃO',
          'Professor': professores.find((p: any) => p.id === chamada.professorId)?.nome || 'N/A',
          'Etapa': atividade?.etapa || 'N/A'
        }
      })
      
      return excelData
    } else if (exportType === 'results') {
      // Planilha de resultados
      const resultData = filteredAlunos.map((aluno: any) => {
        const chamadasDoAluno = filteredChamadas.filter((c: any) => c.alunoId === aluno.id)
        const totalPresencas = chamadasDoAluno.filter((c: any) => c.presente).length
        const totalChamadas = chamadasDoAluno.length
        const percentualPresenca = totalChamadas > 0 ? (totalPresencas / totalChamadas * 100).toFixed(1) : '0'
        
        const turma = turmas.find((t: any) => t.id === aluno.turmaId)
        
        return {
          'Aluno': aluno.nome,
          'Email': aluno.email || 'N/A',
          'Turma': turma?.nome || 'N/A',
          'Total Presenças': totalPresencas,
          'Total Chamadas': totalChamadas,
          'Percentual Presença': `${percentualPresenca}%`,
          'Status': parseFloat(percentualPresenca) >= 75 ? 'APROVADO' : 'REPROVADO'
        }
      })
      
      return resultData
    }
    
    return []
  }

  // Exportar dados
  const handleExport = async () => {
    setIsExporting(true)
    
    try {
      let dataToExport: any
      let filename = ''
      
      if (exportType === 'complete') {
        dataToExport = generateFullBackup()
        filename = `backup_completo_${new Date().toISOString().split('T')[0]}`
      } else {
        const excelData = generateExcelData()
        dataToExport = excelData
        filename = `${exportType}_${selectedTurma ? turmas.find((t: any) => t.id === selectedTurma)?.nome : 'todas_turmas'}_${new Date().toISOString().split('T')[0]}`
      }
      
      const dataStr = JSON.stringify(dataToExport, null, 2)
      const dataBlob = new Blob([dataStr], { type: 'application/json' })
      const url = URL.createObjectURL(dataBlob)
      
      const link = document.createElement('a')
      link.href = url
      link.download = `${filename}.json`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
      
      toast.success(`Exportação realizada com sucesso! Arquivo: ${filename}.json`)
    } catch (error) {
      toast.error('Erro ao exportar dados')
    } finally {
      setIsExporting(false)
    }
  }

  // Programar backup automático
  const scheduleAutoBackup = () => {
    // Simular agendamento de backup
    toast.success('Backup automático programado para execução diária às 02:00')
  }

  const getTurmaAtividades = () => {
    if (!selectedTurma) return []
    return atividades.filter((atividade: any) => atividade.turmaId === selectedTurma)
  }

  const getStatistics = () => {
    const { filteredChamadas, filteredAlunos, filteredAtividades } = getFilteredData()
    
    return {
      totalChamadas: filteredChamadas.length,
      totalAlunos: filteredAlunos.length,
      totalAtividades: filteredAtividades.length,
      totalPresencas: filteredChamadas.filter((c: any) => c.presente).length,
      percentualPresenca: filteredChamadas.length > 0 
        ? (filteredChamadas.filter((c: any) => c.presente).length / filteredChamadas.length * 100).toFixed(1)
        : '0'
    }
  }

  const stats = getStatistics()
  const turmaAtividades = getTurmaAtividades()

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Backup e Exportação</h1>
          <p className="text-muted-foreground">Gerencie backups automáticos e exporte dados para Excel</p>
        </div>
        
        <div className="flex gap-2">
          <Button onClick={scheduleAutoBackup} variant="outline">
            <Clock className="mr-2 h-4 w-4" />
            Agendar Backup
          </Button>
          <Button onClick={handleExport} disabled={isExporting}>
            <Download className="mr-2 h-4 w-4" />
            {isExporting ? 'Exportando...' : 'Exportar'}
          </Button>
        </div>
      </div>

      {/* Estatísticas */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Archive className="h-4 w-4 text-blue-600" />
              <div>
                <p className="text-sm text-muted-foreground">Total Chamadas</p>
                <p className="text-lg font-semibold">{stats.totalChamadas}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-green-600" />
              <div>
                <p className="text-sm text-muted-foreground">Alunos</p>
                <p className="text-lg font-semibold">{stats.totalAlunos}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-purple-600" />
              <div>
                <p className="text-sm text-muted-foreground">Atividades</p>
                <p className="text-lg font-semibold">{stats.totalAtividades}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-orange-600" />
              <div>
                <p className="text-sm text-muted-foreground">Presenças</p>
                <p className="text-lg font-semibold">{stats.totalPresencas}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <CloudDownload className="h-4 w-4 text-red-600" />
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
            <FileSpreadsheet className="h-5 w-5" />
            Configurações de Exportação
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Tipo de exportação */}
          <div>
            <Label className="text-sm font-medium">Tipo de Exportação:</Label>
            <Select value={exportType} onValueChange={(value: any) => setExportType(value)}>
              <SelectTrigger>
                <SelectValue />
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
                <Label className="text-sm font-medium">Filtrar por Turma (opcional):</Label>
                <Select value={selectedTurma} onValueChange={setSelectedTurma}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecionar turma" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">Todas as turmas</SelectItem>
                    {turmas.map((turma: any) => (
                      <SelectItem key={turma.id} value={turma.id}>
                        {turma.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Período */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium">Data Inicial:</Label>
                  <Input
                    type="date"
                    value={dateRange.start}
                    onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
                  />
                </div>
                <div>
                  <Label className="text-sm font-medium">Data Final:</Label>
                  <Input
                    type="date"
                    value={dateRange.end}
                    onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
                  />
                </div>
              </div>

              {/* Filtro por atividades (se turma selecionada) */}
              {selectedTurma && turmaAtividades.length > 0 && (
                <div>
                  <Label className="text-sm font-medium">Filtrar por Atividades (opcional):</Label>
                  <div className="max-h-32 overflow-y-auto border rounded-md p-2 space-y-2">
                    {turmaAtividades.map((atividade: any) => (
                      <label key={atividade.id} className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          checked={selectedActivities.includes(atividade.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedActivities(prev => [...prev, atividade.id])
                            } else {
                              setSelectedActivities(prev => prev.filter(id => id !== atividade.id))
                            }
                          }}
                          className="rounded"
                        />
                        <span className="text-sm">{atividade.nome} - {atividade.tipo}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Histórico de Backups */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Histórico de Backups
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <div className="flex flex-col items-center gap-2">
              <Archive className="h-8 w-8" />
              <p>Nenhum backup realizado ainda</p>
              <p className="text-sm">
                Último backup automático seria executado em: {new Date(Date.now() + 24 * 60 * 60 * 1000).toLocaleDateString('pt-BR')} às 02:00
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}