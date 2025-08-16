import { useState, useMemo } from 'react'
import { useKV } from '@github/spark/hooks'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Calendar, Users, TrendingDown, Trendin
import { ptBR } from 'date-fns/locale'

  id: string
import { Calendar, Users, TrendingDown, TrendingUp, Activity, Clock, Target, BarChart3 } from '@phosphor-icons/react'
import { format, subDays, isWithinInterval, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { User } from '../../App'

interface Turma {
  id: string
interface Ativ
  nome: strin
  pontos: numbe

  id: string
 

  pontosAtribuido

  user: User

  const [turmas] 
  const [ativid
 


  const filt
      return t
    return turm

 

      const chamadaDate = p
      
      
      
        if (!u
      
        const atividade = atividades.find(a
      }
 

interface AnalyticsPageProps {
    const re
 

    
    let totalAbsences = 0
    filteredChamadas.forEach(chamada => {
        // Only count if student is in relevant students li
          if (presente) totalPresences++
  
    })
    const attendanceRate = totalPresences + totalAbsences > 0 
      : 0

      totalClasses,
      totalAbsences,
    }

  con
    
      const dateKey 

      }
      Object.values(chamada.pr
        else dailyData[dateKey].ausentes++
    
    
      const [dayA, monthA] = a.date.split('/').m
      if (monthA !== monthB) return monthA - monthB
    })

  cons
      ? alunos.filter(a => filteredTurmas.some(t => t.id === a.turmaId))
    
    
      Object.entries(chamada.presencas).forEach(([alunoId, presente]) => {
       
      
          if (presente) studentStats
        }
    })
    ret
      
        
      
          turma: turma?.nome || 'Turma não encontrada',

        }
      .filter(student => student.total 
    const totalStudents = selectedTurma === 'all' 
      ? alunos.filter(a => filteredTurmas.some(t => t.id === a.turmaId)).length
      : alunos.filter(a => a.turmaId === selectedTurma).length

    const totalClasses = filteredChamadas.length
    
    let totalPresences = 0
    let totalAbsences = 0
    
    filteredChamadas.forEach(chamada => {
      Object.values(chamada.presencas).forEach(presente => {
        if (presente) totalPresences++
        else totalAbsences++
      })
    })
    
    const attendanceRate = totalPresences + totalAbsences > 0 
      ? (totalPresences / (totalPresences + totalAbsences)) * 100 
      : 0

    return {
      totalStudents,
      totalClasses,
      totalPresences,
      totalAbsences,
      attendanceRate
    }
  }, [filteredChamadas, alunos, selectedTurma, filteredTurmas])

  // Daily attendance chart data
  const dailyAttendanceData = useMemo(() => {
    const dailyData: { [date: string]: { date: string, presentes: number, ausentes: number, total: number } } = {}
    
    filteredChamadas.forEach(chamada => {
      const dateKey = format(parseISO(chamada.data), 'dd/MM', { locale: ptBR })
      
      if (!dailyData[dateKey]) {
        dailyData[dateKey] = { date: dateKey, presentes: 0, ausentes: 0, total: 0 }
      }
      
      Object.values(chamada.presencas).forEach(presente => {
        if (presente) dailyData[dateKey].presentes++
        else dailyData[dateKey].ausentes++
        dailyData[dateKey].total++
      })
    })
    
    return Object.values(dailyData).sort((a, b) => {
      const [dayA, monthA] = a.date.split('/').map(Number)
      const [dayB, monthB] = b.date.split('/').map(Number)
      if (monthA !== monthB) return monthA - monthB
      return dayA - dayB
    })
  }, [filteredChamadas])

  // Student attendance ranking
  const studentRanking = useMemo(() => {
    const studentStats: { [alunoId: string]: { presences: number, total: number } } = {}
    
    filteredChamadas.forEach(chamada => {
      Object.entries(chamada.presencas).forEach(([alunoId, presente]) => {
        if (!studentStats[alunoId]) {
          studentStats[alunoId] = { presences: 0, total: 0 }
        }
        if (presente) studentStats[alunoId].presences++
        studentStats[alunoId].total++
      })
    })
    
    return Object.entries(studentStats)
      .map(([alunoId, stats]) => {
        const aluno = alunos.find(a => a.id === alunoId)
        const turma = turmas.find(t => t.id === aluno?.turmaId)
        
        return {
          alunoId,
          nome: aluno?.nome || 'Aluno não encontrado',
          turma: turma?.nome || 'Turma não encontrada',
          presences: stats.presences,
          total: stats.total,
          rate: stats.total > 0 ? (stats.presences / stats.total) * 100 : 0
        }
      })
      .filter(student => student.total > 0)
      .sort((a, b) => b.rate - a.rate)
      .slice(0, 10)
  }, [filteredChamadas, alunos, turmas])

  // Class types distribution
  const classTypesData = useMemo(() => {
    const distribution = { NORMAL: 0, LOTE: 0, ALEATORIA: 0 }
    
    filteredChamadas.forEach(chamada => {
      distribution[chamada.tipo]++
    })
    
      {/* Su
      { name: 'Normal', value: distribution.NORMAL, color: '#8b5cf6' },
          <CardContent className="p-6">
      { name: 'Aleatória', value: distribution.ALEATORIA, color: '#f59e0b' }
                <p className="text-s
  }, [filteredChamadas])

  // Attendance by etapa
        </Card>
    const etapaData: { [etapa: number]: { presentes: number, total: number } } = {}
    
    filteredChamadas.forEach(chamada => {
      const atividade = atividades.find(a => a.id === chamada.atividadeId)
      if (!atividade) return
      
      if (!etapaData[atividade.etapa]) {
        etapaData[atividade.etapa] = { presentes: 0, total: 0 }
      }
      
      Object.values(chamada.presencas).forEach(presente => {
                <p className="text-sm font-medium text-muted
        etapaData[atividade.etapa].total++
        
    })
    
    return Object.entries(etapaData)
      .map(([etapa, data]) => ({
        etapa: `Etapa ${etapa}`,
        taxa: data.total > 0 ? (data.presentes / data.total) * 100 : 0,
        presentes: data.presentes,
        total: data.total
      }))
      .sort((a, b) => parseInt(a.etapa.split(' ')[1]) - parseInt(b.etapa.split(' ')[1]))
  }, [filteredChamadas, atividades])

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Análise de Presença</h1>
          <p className="text-muted-foreground">Relatórios visuais e estatísticas de frequência</p>
        </div>
        
        <div className="flex flex-wrap gap-3">
          <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
            <SelectTrigger className="w-[140px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Últimos 7 dias</SelectItem>
              <SelectItem value="15">Últimos 15 dias</SelectItem>
              <SelectItem value="30">Últimos 30 dias</SelectItem>
              <SelectItem value="60">Últimos 60 dias</SelectItem>
              <SelectItem value="90">Últimos 90 dias</SelectItem>
                <Area 
          </Select>
          
          <Select value={selectedTurma} onValueChange={setSelectedTurma}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="Selecionar turma" />
                  type="mono
            <SelectContent>
                  stroke="#ef4444" 
              {filteredTurmas.map(turma => (
                <SelectItem key={turma.id} value={turma.id}>
                  {turma.nome}
          </CardContent>
              ))}
        {/* Class Types Dist
          </Select>
          
          <Select value={selectedEtapa} onValueChange={setSelectedEtapa}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Etapa" />
            </CardDescriptio
            <SelectContent>
              <SelectItem value="all">Todas etapas</SelectItem>
              <SelectItem value="1">Etapa 1</SelectItem>
              <SelectItem value="2">Etapa 2</SelectItem>
              <SelectItem value="3">Etapa 3</SelectItem>
                  labelLine=
          </Select>
              
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total de Alunos</p>
                <p className="text-2xl font-bold text-foreground">{analyticsData.totalStudents}</p>
              </div>
              <Users className="h-8 w-8 text-primary" />
            </div>
              Presença p
        </Card>
        
        <Card>
          <CardContent>
            <div className="flex items-center justify-between">
                <Ca
                <p className="text-sm font-medium text-muted-foreground">Chamadas Realizadas</p>
                <p className="text-2xl font-bold text-foreground">{analyticsData.totalClasses}</p>
              </div>
              <Calendar className="h-8 w-8 text-primary" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
            <CardTitle className="flex 
            <div className="flex items-center justify-between">
            </CardT
                <p className="text-sm font-medium text-muted-foreground">Taxa de Presença</p>
                <p className="text-2xl font-bold text-foreground">{analyticsData.attendanceRate.toFixed(1)}%</p>
              </div>
              {analyticsData.attendanceRate >= 75 ? (
                <TrendingUp className="h-8 w-8 text-green-500" />
                  <
                <TrendingDown className="h-8 w-8 text-red-500" />
                
            </div>
                      <p
        </Card>
        
        <Card>
                    </Badge>
            <div className="flex items-center justify-between">
                   
                <p className="text-sm font-medium text-muted-foreground">Total de Presenças</p>
                <p className="text-2xl font-bold text-foreground">{analyticsData.totalPresences}</p>
              </div>
              <Target className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>
          <C

          </CardDescriptio
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="grid grid-co
        <Card>
              <p class
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Frequência Diária
            </CardTitle>
            <CardDescription>
              Presença e faltas por dia no período selecionado
            </CardDescription>
                analyti
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={dailyAttendanceData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
          <div className=
                <Tooltip 
              <div className="space-y-2">
                  formatter={(value, name) => [
                    value,
                    name === 'presentes' ? 'Presentes' : 'Ausentes'
                  ]}
                />
                  <Bad
                  type="monotone" 
                </div>
                  stackId="1"
                  stroke="#10b981" 
                  fill="#10b981"
                </div>
                />
                <Area 
                  type="monotone" 
                  dataKey="ausentes" 
                  stackId="1"
            
                  fill="#ef4444"
              <div className="space
                />
              </AreaChart>
            </ResponsiveContainer>
                    </Ba
        </Card>

        {/* Class Types Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              Tipos de Chamada
            </CardTitle>

              Distribuição dos tipos de chamada realizadas

          </CardHeader>

            <ResponsiveContainer width="100%" height={300}>

                <Pie
                  data={classTypesData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}

                  dataKey="value"

                  {classTypesData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}

                <Tooltip />

            </ResponsiveContainer>

        </Card>
      </div>


      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Presença por Etapa

            <CardDescription>

            </CardDescription>

          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={etapaAttendanceData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="etapa" />
                <YAxis domain={[0, 100]} />
                <Tooltip 
                  formatter={(value) => [`${Number(value).toFixed(1)}%`, 'Taxa de Presença']}
                />
                <Bar dataKey="taxa" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>



        <Card>

            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Ranking de Frequência

            <CardDescription>
              Top 10 alunos com melhor presença
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {studentRanking.slice(0, 8).map((student, index) => (
                <div key={student.alunoId} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-semibold">
                      {index + 1}
                    </div>
                    <div>

                      <p className="text-xs text-muted-foreground">{student.turma}</p>

                  </div>
                  <div className="text-right">
                    <Badge variant={student.rate >= 80 ? "default" : student.rate >= 60 ? "secondary" : "destructive"}>
                      {student.rate.toFixed(1)}%
                    </Badge>
                    <p className="text-xs text-muted-foreground mt-1">
                      {student.presences}/{student.total}

                  </div>

              ))}

          </CardContent>

      </div>

      {/* Detailed Analytics */}

        <CardHeader>

          <CardDescription>

          </CardDescription>

        <CardContent>

            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">Presenças Totais</p>
              <p className="text-3xl font-bold text-green-600">{analyticsData.totalPresences}</p>


            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">Faltas Totais</p>
              <p className="text-3xl font-bold text-red-600">{analyticsData.totalAbsences}</p>
            </div>
            
            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">Taxa Média</p>
              <p className={`text-3xl font-bold ${
                analyticsData.attendanceRate >= 80 ? 'text-green-600' : 
                analyticsData.attendanceRate >= 60 ? 'text-yellow-600' : 'text-red-600'

                {analyticsData.attendanceRate.toFixed(1)}%

            </div>




          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-lg font-semibold mb-3">Distribuição de Frequência</h3>
              <div className="space-y-2">
                <div className="flex justify-between items-center p-2 rounded bg-green-50">
                  <span className="text-sm">Excelente (90-100%)</span>
                  <Badge variant="outline" className="bg-green-100 text-green-800">
                    {studentRanking.filter(s => s.rate >= 90).length} alunos

                </div>
                <div className="flex justify-between items-center p-2 rounded bg-blue-50">
                  <span className="text-sm">Bom (80-89%)</span>
                  <Badge variant="outline" className="bg-blue-100 text-blue-800">
                    {studentRanking.filter(s => s.rate >= 80 && s.rate < 90).length} alunos

                </div>
                <div className="flex justify-between items-center p-2 rounded bg-yellow-50">
                  <span className="text-sm">Regular (60-79%)</span>
                  <Badge variant="outline" className="bg-yellow-100 text-yellow-800">
                    {studentRanking.filter(s => s.rate >= 60 && s.rate < 80).length} alunos

                </div>
                <div className="flex justify-between items-center p-2 rounded bg-red-50">
                  <span className="text-sm">Baixo (&lt;60%)</span>
                  <Badge variant="outline" className="bg-red-100 text-red-800">
                    {studentRanking.filter(s => s.rate < 60).length} alunos
                  </Badge>
                </div>

            </div>

            <div>
              <h3 className="text-lg font-semibold mb-3">Resumo por Tipo de Chamada</h3>
              <div className="space-y-2">
                {classTypesData.map(type => (
                  <div key={type.name} className="flex justify-between items-center p-2 rounded bg-muted/50">
                    <span className="text-sm">{type.name}</span>
                    <Badge variant="outline">
                      {type.value} chamadas
                    </Badge>

                ))}

            </div>
          </div>
        </CardContent>

    </div>

}