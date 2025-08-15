import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTit
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
  Download, 
  Archive, 
  Calendar, 
  FileSpr
  Download, 
  Clock, 
  Archive, 
  Users, 
  Calendar, 
  CloudDownload,
  FileSpreadsheet
} from '@phosphor-icons/react'
import { useKV } from '@github/spark/hooks'
import { User } from '../../App'
import { toast } from 'sonner'

interface BackupPageProps {
  user: User
}

interface BackupData {
  turmas: any[]
  professores: any[]
  alunos: any[]
  atividades: any[]
  chamadas: any[]
  const [selectedActiv
  timestamp: string
  const getFilter
 

    if (selectedTurma) {
      filteredAtividades = atividades.filter(
      filteredChamadas = chamadas.filter((chamada: any)
      )

    if (selectedActivities.length > 0) {
        selectedActivities.includes(chamada.atividadeId)
  
    // Filtrar por período
      filteredChamadas = filteredChamadas.filter((chamad
        const startDate = new Date(dateRange.start)
        return chamadaDate >= startDate && chamadaDate <= endDate
    }

      filteredAlunos,
    }

  const gener
    
      // Plan
        const alu
        const t
        return {
          'Aluno': aluno?.nome || 'N/A',
          'Atividade':
     
   

      return excelData
      // Planilha de resultados
        const alunoCallCount = filt
        const totalPresencas = 
        

          'Aluno': aluno
          'Turma': turma
          'Total Chamadas': totalChamadas,
          'Status': parseFloat(percentualPresenca) >= 75 ? 'APROVADO' : 'REPROVADO'
      })
      return resultData
    
  }
  // 

    try {
      let filename = ''
      if (exportType === 'complete') {
        filename = `backup_completo_${new Date().toISOSt
       
     

      const dataBlob = new
      
      link.href = url
      document.body.appendChild(link)
      document.body.removeChild(link)
      
    } catch (error) {
    } fi
    }

  const sched
    toast.success('Back

    if (!selectedTurma) 
  }
  c

      totalChamadas: filteredChamadas.length,
      totalAtividades: filteredAtiv
      percentualPresenca: filteredChamadas.length > 0 
    
  }
  const stats = getStatistics(

    <div className="space-y-6">
        <div>
          <p className="text-muted-foreground">Gerencie backups automático
        
          <Butto
            Agendar Backup
          'Aluno': aluno?.nome || 'N/A',
          'Turma': turma?.nome || 'N/A',
          'Atividade': atividade?.nome || 'N/A',
          'Tipo Atividade': atividade?.tipo || 'N/A',
          'Presente': chamada.presente ? 'SIM' : 'NÃO',
          'Professor': professores.find((p: any) => p.id === chamada.professorId)?.nome || 'N/A',
          'Etapa': atividade?.etapa || 'N/A'
         
      })
      
      return excelData
    } else if (exportType === 'results') {
      // Planilha de resultados
      const resultData = filteredAlunos.map((aluno: any) => {
              </div>
          </CardContent>
        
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
     
    
      {/* Con
  }

  // Exportar dados
        <CardContent className="spac
    setIsExporting(true)
    
    try {
              <SelectConten
      let filename = ''
      
      if (exportType === 'complete') {
        dataToExport = generateFullBackup()
        filename = `backup_completo_${new Date().toISOString().split('T')[0]}`
      } else {
        const excelData = generateExcelData()
                  </SelectTrigge
        filename = `${exportType}_${selectedTurma ? turmas.find((t: any) => t.id === selectedTurma)?.nome : 'todas_turmas'}_${new Date().toISOString().split('T')[0]}`
       
      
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
              {/* Ati
      toast.error('Erro ao exportar dados')
               
      setIsExporting(false)
     
  }

  // Programar backup automático
                          }}
    // Simular agendamento de backup
    toast.success('Backup automático programado para execução diária às 02:00')
   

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


  const turmaAtividades = getTurmaAtividades()

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">

          <h1 className="text-3xl font-bold text-foreground">Backup e Exportação</h1>
          <p className="text-muted-foreground">Gerencie backups automáticos e exporte dados para Excel</p>
        </div>
        
        <div className="flex gap-2">

            <Clock className="mr-2 h-4 w-4" />

          </Button>

            <Download className="mr-2 h-4 w-4" />
            {isExporting ? 'Exportando...' : 'Exportar'}
          </Button>

      </div>

      {/* Estatísticas */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card>

            <div className="flex items-center gap-2">
              <Archive className="h-4 w-4 text-blue-600" />
              <div>
                <p className="text-sm text-muted-foreground">Total Chamadas</p>
                <p className="text-lg font-semibold">{stats.totalChamadas}</p>

            </div>

        </Card>
        
        <Card>

            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-green-600" />
              <div>
                <p className="text-sm text-muted-foreground">Alunos</p>
                <p className="text-lg font-semibold">{stats.totalAlunos}</p>

            </div>

        </Card>
        
        <Card>

            <div className="flex items-center gap-2">

              <div>

                <p className="text-lg font-semibold">{stats.totalAtividades}</p>
              </div>


        </Card>
        
        <Card>

            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-orange-600" />
              <div>
                <p className="text-sm text-muted-foreground">Presenças</p>
                <p className="text-lg font-semibold">{stats.totalPresencas}</p>

            </div>

        </Card>
        
        <Card>

            <div className="flex items-center gap-2">
              <CloudDownload className="h-4 w-4 text-red-600" />
              <div>
                <p className="text-sm text-muted-foreground">% Presença</p>
                <p className="text-lg font-semibold">{stats.percentualPresenca}%</p>

            </div>
          </CardContent>
        </Card>
      </div>

      {/* Configurações de Exportação */}
      <Card>

          <CardTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5" />
            Configurações de Exportação
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Tipo de exportação */}
          <div>

            <Select value={exportType} onValueChange={(value: any) => setExportType(value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>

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

                <Select value={selectedTurma} onValueChange={setSelectedTurma}>




































































