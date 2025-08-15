import { useState } from 'react'
import { useKV } from '@github/spark/hooks'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Checkbox } from '@/components/ui/checkbox'
import { toast } from 'sonner'
import { 
  Download, 
  Upload, 
  Database, 
  Calendar, 
  Users, 
  BookOpen, 
  Clock,
  FileSpreadsheet,
  Shield,
  Archive,
  CloudDownload
} from '@phosphor-icons/react'
import { User } from '../../App'
import { ExcelExporter, generateFilename } from '../../lib/excel-export'
import { useBackupScheduler } from '../../lib/backup-scheduler'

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
  configuracoes: any
  timestamp: string
  version: string
}

export function BackupPage({ user }: BackupPageProps) {
  const [turmas] = useKV('turmas', [])
  const [professores] = useKV('professores', [])
  const [alunos] = useKV('alunos', [])
  const [atividades] = useKV('atividades', [])
  const [chamadas] = useKV('chamadas', [])
  const [resultados] = useKV('resultados_participacao', [])
  const [configuracoes] = useKV('configuracoes', {})
  
  const { backupConfig, updateSchedule, getLastBackupTime, executeManualBackup } = useBackupScheduler()
  
  const [isExporting, setIsExporting] = useState(false)
  const [isImporting, setIsImporting] = useState(false)
  const [selectedTurma, setSelectedTurma] = useState('all')
  const [selectedActivities, setSelectedActivities] = useState<string[]>([])
  const [exportType, setExportType] = useState<'complete' | 'attendance' | 'results'>('attendance')
  const [dateRange, setDateRange] = useState({ start: '', end: '' })

  // Gerar backup completo do sistema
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
    if (selectedTurma && selectedTurma !== 'all') {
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
        const chamdasDoAluno = filteredChamadas.filter((c: any) => c.alunoId === aluno.id)
        const totalPresencas = chamdasDoAluno.filter((c: any) => c.presente).length
        const totalChamadas = chamdasDoAluno.length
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
      const { filteredChamadas, filteredAlunos, filteredAtividades } = getFilteredData()
      const turmaName = selectedTurma && selectedTurma !== 'all' ? turmas.find((t: any) => t.id === selectedTurma)?.nome : undefined
      
      if (exportType === 'complete') {
        const backupData = generateFullBackup()
        const filename = generateFilename('backup_completo')
        ExcelExporter.exportFullBackup(backupData, filename)
        toast.success(`Backup completo exportado! Arquivo: ${filename}.xlsx`)
        
      } else if (exportType === 'attendance') {
        const filename = generateFilename('relatorio_presencas', turmaName, dateRange)
        ExcelExporter.exportAttendanceData(
          filteredChamadas,
          filteredAlunos,
          filteredAtividades,
          turmas,
          professores,
          filename
        )
        toast.success(`Relatório de presenças exportado! Arquivo: ${filename}.xlsx`)
        
      } else if (exportType === 'results') {
        const filename = generateFilename('relatorio_resultados', turmaName, dateRange)
        ExcelExporter.exportResultsData(
          filteredChamadas,
          filteredAlunos,
          turmas,
          filename
        )
        toast.success(`Relatório de resultados exportado! Arquivo: ${filename}.xlsx`)
      }
      
    } catch (error) {
      console.error('Erro na exportação:', error)
      toast.error('Erro ao exportar dados. Tente novamente.')
    } finally {
      setIsExporting(false)
    }
  }

  // Programar backup automático
  const scheduleAutomaticBackup = async () => {
    try {
      await updateSchedule({ enabled: !backupConfig.enabled })
      if (!backupConfig.enabled) {
        toast.success('Backup automático ativado!')
      } else {
        toast.success('Backup automático desativado!')
      }
    } catch (error) {
      toast.error('Erro ao configurar backup automático')
    }
  }

  // Executar backup manual
  const handleManualBackup = async () => {
    try {
      const success = await executeManualBackup()
      if (success) {
        toast.success('Backup manual executado com sucesso!')
      } else {
        toast.error('Erro ao executar backup manual')
      }
    } catch (error) {
      toast.error('Erro ao executar backup manual')
    }
  }

  const getTurmaAtividades = () => {
    if (!selectedTurma || selectedTurma === 'all') return []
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
          <Button variant="outline" onClick={scheduleAutomaticBackup}>
            <Clock className="mr-2 h-4 w-4" />
            {backupConfig.enabled ? 'Desativar Backup' : 'Ativar Backup'}
          </Button>
          <Button variant="outline" onClick={handleManualBackup}>
            <Database className="mr-2 h-4 w-4" />
            Backup Manual
          </Button>
          <Button 
            variant="outline" 
            onClick={() => {
              try {
                ExcelExporter.exportAttendanceSummary(chamadas, alunos, atividades, turmas)
                toast.success('Resumo de presenças exportado!')
              } catch (error) {
                toast.error('Erro ao exportar resumo')
              }
            }}
          >
            <FileSpreadsheet className="mr-2 h-4 w-4" />
            Resumo Excel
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
            <label className="text-sm font-medium">Tipo de Exportação:</label>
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
                <label className="text-sm font-medium">Filtrar por Turma (opcional):</label>
                <Select value={selectedTurma} onValueChange={setSelectedTurma}>
                  <SelectTrigger>
                    <SelectValue placeholder="Todas as turmas" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas as turmas</SelectItem>
                    {turmas.map((turma: any) => (
                      <SelectItem key={turma.id} value={turma.id || `turma-${turma.nome}`}>
                        {turma.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Filtro por atividades */}
              {selectedTurma && selectedTurma !== 'all' && turmaAtividades.length > 0 && (
                <div>
                  <label className="text-sm font-medium">Atividades Específicas (opcional):</label>
                  <div className="mt-2 space-y-2 max-h-40 overflow-y-auto border rounded-lg p-3">
                    {turmaAtividades.map((atividade: any) => (
                      <label key={atividade.id} className="flex items-center gap-2 cursor-pointer">
                        <Checkbox
                          checked={selectedActivities.includes(atividade.id)}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setSelectedActivities(prev => [...prev, atividade.id])
                            } else {
                              setSelectedActivities(prev => prev.filter(id => id !== atividade.id))
                            }
                          }}
                        />
                        <span className="text-sm">{atividade.nome}</span>
                        <Badge variant="outline" className="text-xs">{atividade.tipo}</Badge>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {/* Filtro por período */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Data Início (opcional):</label>
                  <input
                    type="date"
                    value={dateRange.start}
                    onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
                    className="w-full mt-1 px-3 py-2 border border-input rounded-md"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Data Fim (opcional):</label>
                  <input
                    type="date"
                    value={dateRange.end}
                    onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
                    className="w-full mt-1 px-3 py-2 border border-input rounded-md"
                  />
                </div>
              </div>
            </>
          )}

          {/* Preview dos dados */}
          {exportType !== 'complete' && (
            <div className="p-4 bg-muted rounded-lg">
              <h4 className="font-medium mb-2">Preview dos Dados:</h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">Registros:</span>
                  <p className="font-medium">{stats.totalChamadas}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Alunos:</span>
                  <p className="font-medium">{stats.totalAlunos}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Atividades:</span>
                  <p className="font-medium">{stats.totalAtividades}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">% Presença:</span>
                  <p className="font-medium">{stats.percentualPresenca}%</p>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Backup Automático */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Backup Automático
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <Clock className="h-4 w-4 text-blue-600" />
                <span className="font-medium text-blue-700">Configuração Atual</span>
              </div>
              <div className="space-y-2">
                <p className="text-sm text-blue-600">
                  Status: <strong>{backupConfig.enabled ? 'ATIVADO' : 'DESATIVADO'}</strong>
                </p>
                <p className="text-sm text-blue-600">
                  Frequência: <strong>{backupConfig.frequency === 'daily' ? 'Diária' : backupConfig.frequency === 'weekly' ? 'Semanal' : 'Mensal'}</strong>
                </p>
                <p className="text-sm text-blue-600">
                  Horário: <strong>{backupConfig.time}</strong>
                </p>
                <p className="text-xs text-blue-500">
                  Último backup: {getLastBackupTime() 
                    ? new Date(getLastBackupTime()!).toLocaleString('pt-BR')
                    : 'Nunca executado'
                  }
                </p>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <div>
                <label className="text-sm font-medium">Frequência:</label>
                <Select 
                  value={backupConfig.frequency} 
                  onValueChange={(value: any) => updateSchedule({ frequency: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="daily">Diária</SelectItem>
                    <SelectItem value="weekly">Semanal</SelectItem>
                    <SelectItem value="monthly">Mensal</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <label className="text-sm font-medium">Horário:</label>
                <input
                  type="time"
                  value={backupConfig.time}
                  onChange={(e) => updateSchedule({ time: e.target.value })}
                  className="w-full mt-1 px-3 py-2 border border-input rounded-md"
                />
              </div>
              
              <div className="flex items-center gap-2 mt-6">
                <Checkbox
                  checked={backupConfig.autoExport}
                  onCheckedChange={(checked) => updateSchedule({ autoExport: checked as boolean })}
                />
                <label className="text-sm">Exportar automaticamente</label>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Button variant="outline" className="h-auto p-4">
                <div className="text-center">
                  <Database className="h-6 w-6 mx-auto mb-2" />
                  <p className="font-medium">Backup Diário</p>
                  <p className="text-xs text-muted-foreground">Automático às 02:00</p>
                </div>
              </Button>
              
              <Button variant="outline" className="h-auto p-4">
                <div className="text-center">
                  <Archive className="h-6 w-6 mx-auto mb-2" />
                  <p className="font-medium">Backup Semanal</p>
                  <p className="text-xs text-muted-foreground">Domingos às 01:00</p>
                </div>
              </Button>
              
              <Button variant="outline" className="h-auto p-4">
                <div className="text-center">
                  <CloudDownload className="h-6 w-6 mx-auto mb-2" />
                  <p className="font-medium">Backup Mensal</p>
                  <p className="text-xs text-muted-foreground">1º dia às 00:00</p>
                </div>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Histórico de Backups */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Archive className="h-5 w-5" />
            Histórico de Backups
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[1, 2, 3].map((item) => (
              <div key={item} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-3">
                  <Database className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="font-medium">Backup Automático #{item}</p>
                    <p className="text-sm text-muted-foreground">
                      {new Date(Date.now() - item * 24 * 60 * 60 * 1000).toLocaleDateString('pt-BR')} às 02:00
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">2.5 MB</Badge>
                  <Button variant="outline" size="sm">
                    <Download className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}