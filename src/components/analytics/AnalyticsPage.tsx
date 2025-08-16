import { useState, useMemo } from 'react'
import { useKV } from '@github/spark/hooks'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell, Area, AreaChart } from 'recharts'
import { Calendar, Users, TrendingDown, TrendingUp, Activity, Clock, Target, BarChart3 } from '@phosphor-icons/react'
import { format, subDays, isWithinInterval, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { User } from '../../App'

interface Turma {
  id: string
  nome: string
  ano: string
  serie: string
  periodo: 'MANHA' | 'TARDE' | 'NOITE'
  maxAlunos: number
}

interface Aluno {
  id: string
  nome: string
  email: string
  turmaId: string
  etapa: number
}

interface Atividade {
  id: string
  nome: string
  etapa: number
  pontos: number
}

interface ChamadaRegistro {
  id: string
  turmaId: string
  atividadeId: string
  data: string
  tipo: 'NORMAL' | 'LOTE' | 'ALEATORIA'
  presencas: { [alunoId: string]: boolean }
  pontosAtribuidos?: { [alunoId: string]: number }
}

interface AnalyticsPageProps {
  user: User
}

export function AnalyticsPage({ user }: AnalyticsPageProps) {
  const [turmas] = useKV<Turma[]>('turmas', [])
  const [alunos] = useKV<Aluno[]>('alunos', [])
  const [atividades] = useKV<Atividade[]>('atividades', [])
  const [chamadas] = useKV<ChamadaRegistro[]>('chamadas', [])
  
  const [selectedTurma, setSelectedTurma] = useState<string>('all')
  const [selectedPeriod, setSelectedPeriod] = useState<string>('30')
  const [selectedEtapa, setSelectedEtapa] = useState<string>('all')

  // Filter data based on user role and selections
  const filteredTurmas = useMemo(() => {
    if (user.role === 'PROFESSOR' && user.turmasVinculadas) {
      return turmas.filter(t => user.turmasVinculadas!.includes(t.id))
    }
    return turmas
  }, [turmas, user])

  const filteredChamadas = useMemo(() => {
    const endDate = new Date()
    const startDate = subDays(endDate, parseInt(selectedPeriod))
    
    return chamadas.filter(chamada => {
      const chamadaDate = parseISO(chamada.data)
      const withinPeriod = isWithinInterval(chamadaDate, { start: startDate, end: endDate })
      
      if (!withinPeriod) return false
      
      if (selectedTurma !== 'all' && chamada.turmaId !== selectedTurma) return false
      
      if (user.role === 'PROFESSOR' && user.turmasVinculadas) {
        if (!user.turmasVinculadas.includes(chamada.turmaId)) return false
      }
      
      if (selectedEtapa !== 'all') {
        const atividade = atividades.find(a => a.id === chamada.atividadeId)
        if (!atividade || atividade.etapa !== parseInt(selectedEtapa)) return false
      }
      
      return true
    })
  }, [chamadas, selectedTurma, selectedPeriod, selectedEtapa, user, atividades])

  // Calculate analytics data
  const analyticsData = useMemo(() => {
    const relevantAlunos = selectedTurma === 'all' 
      ? alunos.filter(a => filteredTurmas.some(t => t.id === a.turmaId))
      : alunos.filter(a => a.turmaId === selectedTurma)
    
    const totalStudents = relevantAlunos.length
    const totalClasses = filteredChamadas.length
    
    let totalPresences = 0
    let totalAbsences = 0
    
    filteredChamadas.forEach(chamada => {
      Object.entries(chamada.presencas).forEach(([alunoId, presente]) => {
        // Only count if student is in relevant students list
        if (relevantAlunos.some(a => a.id === alunoId)) {
          if (presente) totalPresences++
          else totalAbsences++
        }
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
    const relevantAlunos = selectedTurma === 'all' 
      ? alunos.filter(a => filteredTurmas.some(t => t.id === a.turmaId))
      : alunos.filter(a => a.turmaId === selectedTurma)
    
    const studentStats: { [alunoId: string]: { presences: number, total: number } } = {}
    
    filteredChamadas.forEach(chamada => {
      Object.entries(chamada.presencas).forEach(([alunoId, presente]) => {
        // Only count if student is in relevant students list
        if (relevantAlunos.some(a => a.id === alunoId)) {
          if (!studentStats[alunoId]) {
            studentStats[alunoId] = { presences: 0, total: 0 }
          }
          if (presente) studentStats[alunoId].presences++
          studentStats[alunoId].total++
        }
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
  }, [filteredChamadas, alunos, turmas, selectedTurma, filteredTurmas])

  // Class types distribution
  const classTypesData = useMemo(() => {
    const distribution = { NORMAL: 0, LOTE: 0, ALEATORIA: 0 }
    
    filteredChamadas.forEach(chamada => {
      distribution[chamada.tipo]++
    })
    
    return [
      { name: 'Normal', value: distribution.NORMAL, color: '#8b5cf6' },
      { name: 'Lote', value: distribution.LOTE, color: '#3b82f6' },
      { name: 'Aleatória', value: distribution.ALEATORIA, color: '#f59e0b' }
    ].filter(item => item.value > 0)
  }, [filteredChamadas])

  // Attendance by etapa
  const etapaAttendanceData = useMemo(() => {
    const etapaData: { [etapa: number]: { presentes: number, total: number } } = {}
    
    filteredChamadas.forEach(chamada => {
      const atividade = atividades.find(a => a.id === chamada.atividadeId)
      if (!atividade) return
      
      if (!etapaData[atividade.etapa]) {
        etapaData[atividade.etapa] = { presentes: 0, total: 0 }
      }
      
      Object.values(chamada.presencas).forEach(presente => {
        if (presente) etapaData[atividade.etapa].presentes++
        etapaData[atividade.etapa].total++
      })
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
            </SelectContent>
          </Select>
          
          <Select value={selectedTurma} onValueChange={setSelectedTurma}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="Selecionar turma" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as turmas</SelectItem>
              {filteredTurmas.map(turma => (
                <SelectItem key={turma.id} value={turma.id}>
                  {turma.nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          <Select value={selectedEtapa} onValueChange={setSelectedEtapa}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Etapa" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas etapas</SelectItem>
              <SelectItem value="1">Etapa 1</SelectItem>
              <SelectItem value="2">Etapa 2</SelectItem>
              <SelectItem value="3">Etapa 3</SelectItem>
            </SelectContent>
          </Select>
        </div>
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
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Chamadas Realizadas</p>
                <p className="text-2xl font-bold text-foreground">{analyticsData.totalClasses}</p>
              </div>
              <Calendar className="h-8 w-8 text-primary" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Taxa de Presença</p>
                <p className="text-2xl font-bold text-foreground">{analyticsData.attendanceRate.toFixed(1)}%</p>
              </div>
              {analyticsData.attendanceRate >= 75 ? (
                <TrendingUp className="h-8 w-8 text-green-500" />
              ) : (
                <TrendingDown className="h-8 w-8 text-red-500" />
              )}
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total de Presenças</p>
                <p className="text-2xl font-bold text-foreground">{analyticsData.totalPresences}</p>
              </div>
              <Target className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Attendance Trend */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Frequência Diária
            </CardTitle>
            <CardDescription>
              Presença e faltas por dia no período selecionado
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={dailyAttendanceData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip 
                  labelFormatter={(label) => `Data: ${label}`}
                  formatter={(value, name) => [
                    value,
                    name === 'presentes' ? 'Presentes' : 'Ausentes'
                  ]}
                />
                <Area 
                  type="monotone" 
                  dataKey="presentes" 
                  stackId="1"
                  stroke="#10b981" 
                  fill="#10b981"
                  fillOpacity={0.6}
                />
                <Area 
                  type="monotone" 
                  dataKey="ausentes" 
                  stackId="1"
                  stroke="#ef4444" 
                  fill="#ef4444"
                  fillOpacity={0.6}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Class Types Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              Tipos de Chamada
            </CardTitle>
            <CardDescription>
              Distribuição dos tipos de chamada realizadas
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={classTypesData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {classTypesData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Attendance by Etapa */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Presença por Etapa
            </CardTitle>
            <CardDescription>
              Taxa de frequência em cada etapa do curso
            </CardDescription>
          </CardHeader>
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
        </Card>

        {/* Top Students */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Ranking de Frequência
            </CardTitle>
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
                      <p className="font-medium text-sm">{student.nome}</p>
                      <p className="text-xs text-muted-foreground">{student.turma}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <Badge variant={student.rate >= 80 ? "default" : student.rate >= 60 ? "secondary" : "destructive"}>
                      {student.rate.toFixed(1)}%
                    </Badge>
                    <p className="text-xs text-muted-foreground mt-1">
                      {student.presences}/{student.total}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Analytics */}
      <Card>
        <CardHeader>
          <CardTitle>Estatísticas Detalhadas</CardTitle>
          <CardDescription>
            Resumo completo da frequência no período selecionado
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">Presenças Totais</p>
              <p className="text-3xl font-bold text-green-600">{analyticsData.totalPresences}</p>
            </div>
            
            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">Faltas Totais</p>
              <p className="text-3xl font-bold text-red-600">{analyticsData.totalAbsences}</p>
            </div>
            
            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">Taxa Média</p>
              <p className={`text-3xl font-bold ${
                analyticsData.attendanceRate >= 80 ? 'text-green-600' : 
                analyticsData.attendanceRate >= 60 ? 'text-yellow-600' : 'text-red-600'
              }`}>
                {analyticsData.attendanceRate.toFixed(1)}%
              </p>
            </div>
          </div>

          <Separator className="my-6" />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-lg font-semibold mb-3">Distribuição de Frequência</h3>
              <div className="space-y-2">
                <div className="flex justify-between items-center p-2 rounded bg-green-50">
                  <span className="text-sm">Excelente (90-100%)</span>
                  <Badge variant="outline" className="bg-green-100 text-green-800">
                    {studentRanking.filter(s => s.rate >= 90).length} alunos
                  </Badge>
                </div>
                <div className="flex justify-between items-center p-2 rounded bg-blue-50">
                  <span className="text-sm">Bom (80-89%)</span>
                  <Badge variant="outline" className="bg-blue-100 text-blue-800">
                    {studentRanking.filter(s => s.rate >= 80 && s.rate < 90).length} alunos
                  </Badge>
                </div>
                <div className="flex justify-between items-center p-2 rounded bg-yellow-50">
                  <span className="text-sm">Regular (60-79%)</span>
                  <Badge variant="outline" className="bg-yellow-100 text-yellow-800">
                    {studentRanking.filter(s => s.rate >= 60 && s.rate < 80).length} alunos
                  </Badge>
                </div>
                <div className="flex justify-between items-center p-2 rounded bg-red-50">
                  <span className="text-sm">Baixo (&lt;60%)</span>
                  <Badge variant="outline" className="bg-red-100 text-red-800">
                    {studentRanking.filter(s => s.rate < 60).length} alunos
                  </Badge>
                </div>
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
                  </div>
                ))}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}