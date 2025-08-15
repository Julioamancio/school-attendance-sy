import * as XLSX from 'xlsx'
import { saveAs } from 'file-saver'

export interface ExcelExportOptions {
  filename: string
  sheetName?: string
  data: any[]
  headers?: string[]
}

export interface AttendanceRecord {
  data: string
  aluno: string
  turma: string
  atividade: string
  tipoAtividade: string
  presente: string
  professor: string
  etapa: string
}

export interface ResultRecord {
  aluno: string
  email: string
  turma: string
  totalPresencas: number
  totalChamadas: number
  percentualPresenca: string
  status: string
}

export class ExcelExporter {
  static exportToExcel(options: ExcelExportOptions): void {
    try {
      // Criar workbook
      const workbook = XLSX.utils.book_new()
      
      // Criar worksheet
      const worksheet = XLSX.utils.json_to_sheet(options.data)
      
      // Configurar largura das colunas
      const maxLengths: number[] = []
      
      // Calcular largura baseada no conteúdo
      if (options.data.length > 0) {
        const firstRow = options.data[0]
        Object.keys(firstRow).forEach((key, index) => {
          const maxLength = Math.max(
            key.length,
            ...options.data.map(row => String(row[key] || '').length)
          )
          maxLengths[index] = Math.min(Math.max(maxLength + 2, 10), 50)
        })
      }
      
      worksheet['!cols'] = maxLengths.map(width => ({ wch: width }))
      
      // Adicionar planilha ao workbook
      XLSX.utils.book_append_sheet(workbook, worksheet, options.sheetName || 'Dados')
      
      // Gerar arquivo Excel
      const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' })
      
      // Fazer download
      const data = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
      saveAs(data, `${options.filename}.xlsx`)
      
    } catch (error) {
      console.error('Erro ao exportar Excel:', error)
      throw new Error('Falha ao gerar arquivo Excel')
    }
  }

  static exportAttendanceData(
    chamadas: any[],
    alunos: any[],
    atividades: any[],
    turmas: any[],
    professores: any[],
    filename: string = 'relatorio_presencas'
  ): void {
    const excelData: AttendanceRecord[] = chamadas.map((chamada: any) => {
      const aluno = alunos.find((a: any) => a.id === chamada.alunoId)
      const atividade = atividades.find((a: any) => a.id === chamada.atividadeId)
      const turma = turmas.find((t: any) => t.id === atividade?.turmaId)
      const professor = professores.find((p: any) => p.id === chamada.professorId)
      
      return {
        data: new Date(chamada.data).toLocaleDateString('pt-BR'),
        aluno: aluno?.nome || 'N/A',
        turma: turma?.nome || 'N/A',
        atividade: atividade?.nome || 'N/A',
        tipoAtividade: atividade?.tipo || 'N/A',
        presente: chamada.presente ? 'SIM' : 'NÃO',
        professor: professor?.nome || 'N/A',
        etapa: atividade?.etapa || 'N/A'
      }
    })

    this.exportToExcel({
      filename,
      sheetName: 'Relatório de Presenças',
      data: excelData
    })
  }

  static exportResultsData(
    chamadas: any[],
    alunos: any[],
    turmas: any[],
    filename: string = 'relatorio_resultados'
  ): void {
    const resultData: ResultRecord[] = alunos.map((aluno: any) => {
      const chamadasDoAluno = chamadas.filter((c: any) => c.alunoId === aluno.id)
      const totalPresencas = chamadasDoAluno.filter((c: any) => c.presente).length
      const totalChamadas = chamadasDoAluno.length
      const percentualPresenca = totalChamadas > 0 
        ? (totalPresencas / totalChamadas * 100).toFixed(1) 
        : '0'
      
      const turma = turmas.find((t: any) => t.id === aluno.turmaId)
      
      return {
        aluno: aluno.nome,
        email: aluno.email || 'N/A',
        turma: turma?.nome || 'N/A',
        totalPresencas,
        totalChamadas,
        percentualPresenca: `${percentualPresenca}%`,
        status: parseFloat(percentualPresenca) >= 75 ? 'APROVADO' : 'REPROVADO'
      }
    })

    this.exportToExcel({
      filename,
      sheetName: 'Relatório de Resultados',
      data: resultData
    })
  }

  static exportFullBackup(
    allData: any,
    filename: string = 'backup_completo'
  ): void {
    try {
      const workbook = XLSX.utils.book_new()
      
      // Criar uma planilha para cada tipo de dados
      const dataTypes = [
        { key: 'turmas', name: 'Turmas' },
        { key: 'professores', name: 'Professores' },
        { key: 'alunos', name: 'Alunos' },
        { key: 'atividades', name: 'Atividades' },
        { key: 'chamadas', name: 'Chamadas' },
        { key: 'resultados', name: 'Resultados' }
      ]
      
      dataTypes.forEach(({ key, name }) => {
        if (allData[key] && Array.isArray(allData[key]) && allData[key].length > 0) {
          const worksheet = XLSX.utils.json_to_sheet(allData[key])
          XLSX.utils.book_append_sheet(workbook, worksheet, name)
        }
      })
      
      // Adicionar informações do backup
      const infoSheet = XLSX.utils.json_to_sheet([{
        'Data do Backup': new Date(allData.timestamp).toLocaleString('pt-BR'),
        'Versão': allData.version,
        'Total Turmas': allData.turmas?.length || 0,
        'Total Professores': allData.professores?.length || 0,
        'Total Alunos': allData.alunos?.length || 0,
        'Total Atividades': allData.atividades?.length || 0,
        'Total Chamadas': allData.chamadas?.length || 0,
        'Total Resultados': allData.resultados?.length || 0
      }])
      XLSX.utils.book_append_sheet(workbook, infoSheet, 'Info do Backup')
      
      // Gerar arquivo Excel
      const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' })
      const data = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
      saveAs(data, `${filename}.xlsx`)
      
    } catch (error) {
      console.error('Erro ao exportar backup completo:', error)
      throw new Error('Falha ao gerar backup completo')
    }
  }

  static exportAttendanceSummary(
    chamadas: any[],
    alunos: any[],
    atividades: any[],
    turmas: any[],
    filename: string = 'resumo_presencas'
  ): void {
    try {
      const workbook = XLSX.utils.book_new()
      
      // Resumo por turma
      const resumoPorTurma = turmas.map((turma: any) => {
        const alunosDaTurma = alunos.filter((a: any) => a.turmaId === turma.id)
        const atividadesDaTurma = atividades.filter((a: any) => a.turmaId === turma.id)
        const atividadeIds = atividadesDaTurma.map((a: any) => a.id)
        const chamadasDaTurma = chamadas.filter((c: any) => atividadeIds.includes(c.atividadeId))
        
        const totalPresencas = chamadasDaTurma.filter((c: any) => c.presente).length
        const totalChamadas = chamadasDaTurma.length
        const percentualPresenca = totalChamadas > 0 ? (totalPresencas / totalChamadas * 100).toFixed(1) : '0'
        
        return {
          'Turma': turma.nome,
          'Total Alunos': alunosDaTurma.length,
          'Total Atividades': atividadesDaTurma.length,
          'Total Chamadas': totalChamadas,
          'Total Presenças': totalPresencas,
          'Percentual Presença': `${percentualPresenca}%`
        }
      })
      
      // Resumo por atividade
      const resumoPorAtividade = atividades.map((atividade: any) => {
        const chamadasDaAtividade = chamadas.filter((c: any) => c.atividadeId === atividade.id)
        const totalPresencas = chamadasDaAtividade.filter((c: any) => c.presente).length
        const totalChamadas = chamadasDaAtividade.length
        const percentualPresenca = totalChamadas > 0 ? (totalPresencas / totalChamadas * 100).toFixed(1) : '0'
        
        const turma = turmas.find((t: any) => t.id === atividade.turmaId)
        
        return {
          'Atividade': atividade.nome,
          'Turma': turma?.nome || 'N/A',
          'Tipo': atividade.tipo,
          'Etapa': atividade.etapa,
          'Total Chamadas': totalChamadas,
          'Total Presenças': totalPresencas,
          'Percentual Presença': `${percentualPresenca}%`
        }
      })
      
      // Adicionar planilhas
      const turmasSheet = XLSX.utils.json_to_sheet(resumoPorTurma)
      const atividadesSheet = XLSX.utils.json_to_sheet(resumoPorAtividade)
      
      XLSX.utils.book_append_sheet(workbook, turmasSheet, 'Resumo por Turma')
      XLSX.utils.book_append_sheet(workbook, atividadesSheet, 'Resumo por Atividade')
      
      // Gerar arquivo Excel
      const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' })
      const data = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
      saveAs(data, `${filename}.xlsx`)
      
    } catch (error) {
      console.error('Erro ao exportar resumo:', error)
      throw new Error('Falha ao gerar resumo de presenças')
    }
  }
}

// Utility para gerar nome de arquivo baseado em filtros
export const generateFilename = (
  type: string,
  turmaName?: string,
  dateRange?: { start: string; end: string }
): string => {
  const date = new Date().toISOString().split('T')[0]
  let filename = `${type}_${date}`
  
  if (turmaName) {
    filename += `_${turmaName.replace(/\s+/g, '_').toLowerCase()}`
  }
  
  if (dateRange?.start && dateRange?.end) {
    filename += `_${dateRange.start}_a_${dateRange.end}`
  }
  
  return filename
}