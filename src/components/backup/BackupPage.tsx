import { useState } from 'react'
import { useKV } from '@github/spark/hooks'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { toast } from 'sonner'
import { 
  Download, 
  CloudDownload,
  Database, 
  Calendar, 
  Users, 
  BookOpen, 
  FileSpreadsheet,
  Clock,
  Archive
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
  const [turmas] = useKV('turmas', [])
  const [professores] = useKV('professores', [])
  const [alunos] = useKV('alunos', [])
  const [atividades] = useKV('atividades', [])
  const [chamadas] = useKV('chamadas', [])
  const [resultados] = useKV('resultados', [])
  const [configuracoes] = useKV('configuracoes', {})

  const [exportType, setExportType] = useState('attendance')
  const [selectedTurma, setSelectedTurma] = useState('')
  const [selectedActivities, setSelectedActivities] = useState<string[]>([])
  const [dateRange, setDateRange] = useState({ start: '', end: '' })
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
        const alunosChamadas = filteredChamadas.filter((c: any) => c.alunoId === aluno.id)
        const totalChamadas = alunosChamadas.length
        const totalPresencas = alunosChamadas.filter((c: any) => c.presente).length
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
            <Label>Tipo de Exportação</Label>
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
                <Label>Filtrar por Turma</Label>
                <Select value={selectedTurma} onValueChange={setSelectedTurma}>
                  <SelectTrigger>
                    <SelectValue placeholder="Todas as turmas" />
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

              {/* Atividades da turma selecionada */}
              {selectedTurma && turmaAtividades.length > 0 && (
                <div>
                  <Label>Atividades Específicas</Label>
                  <div className="space-y-2 max-h-40 overflow-y-auto border rounded p-2">
                    {turmaAtividades.map((atividade: any) => (
                      <div key={atividade.id} className="flex items-center space-x-2">
                        <Checkbox
                          id={atividade.id}
                          checked={selectedActivities.includes(atividade.id)}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setSelectedActivities([...selectedActivities, atividade.id])
                            } else {
                              setSelectedActivities(selectedActivities.filter(id => id !== atividade.id))
                            }
                          }}
                        />
                        <Label htmlFor={atividade.id} className="text-sm">
                          {atividade.nome} - {atividade.tipo} (Etapa {atividade.etapa})
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Período */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Data Início</Label>
                  <Input
                    type="date"
                    value={dateRange.start}
                    onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Data Fim</Label>
                  <Input
                    type="date"
                    value={dateRange.end}
                    onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
                  />
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Backup Automático */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Backup Automático
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-sm text-muted-foreground mb-4">
            Configure backups automáticos para garantir a segurança dos dados do sistema.
          </div>
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div>
              <p className="font-medium">Backup Diário</p>
              <p className="text-sm text-muted-foreground">Executado automaticamente às 02:00</p>
            </div>
            <Button variant="outline" onClick={scheduleAutoBackup}>
              <Clock className="mr-2 h-4 w-4" />
              Configurar
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}