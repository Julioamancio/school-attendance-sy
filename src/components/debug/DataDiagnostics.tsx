import { useEffect, useState } from 'react'
import { useKV } from '@github/spark/hooks'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Bug, Database, RefreshCcw, CheckCircle, AlertTriangle, Trash, Wrench } from '@phosphor-icons/react'
import { toast } from 'sonner'
import { DataRepair } from './DataRepair'
import { DataBackup } from './DataBackup'

interface DataDiagnostic {
  key: string
  value: any
  type: string
  isValid: boolean
  issue?: string
  suggestions?: string[]
}

export function DataDiagnostics() {
  const [diagnostics, setDiagnostics] = useState<DataDiagnostic[]>([])
  const [loading, setLoading] = useState(true)
  const [autoFixing, setAutoFixing] = useState(false)
  
  // KV hooks para correção de dados
  const [turmas, setTurmas] = useKV('turmas', [])
  const [alunos, setAlunos] = useKV('alunos', [])
  const [professores, setProfessores] = useKV('professores', [])
  const [atividades, setAtividades] = useKV('atividades', [])
  const [chamadas, setChamadas] = useKV('chamadas', [])
  const [pontuacoes, setPontuacoes] = useKV('pontuacoes', [])

  const validateData = (key: string, value: any): { isValid: boolean; issue?: string; suggestions?: string[] } => {
    if (value === undefined || value === null) {
      return { 
        isValid: false, 
        issue: 'Valor nulo ou indefinido',
        suggestions: ['Resetar para array vazio', 'Remover chave'] 
      }
    }

    if (typeof value === 'string' && value.trim() === '') {
      return { 
        isValid: false, 
        issue: 'String vazia',
        suggestions: ['Definir valor padrão', 'Remover chave'] 
      }
    }

    // Validações específicas por tipo de dados
    if (key === 'turmas') {
      if (!Array.isArray(value)) {
        return { 
          isValid: false, 
          issue: 'Turmas deve ser um array',
          suggestions: ['Converter para array', 'Resetar turmas'] 
        }
      }
      
      const invalidTurmas = value.filter(t => !t?.id || !t?.nome || !t?.serie)
      if (invalidTurmas.length > 0) {
        return { 
          isValid: false, 
          issue: `${invalidTurmas.length} turmas com dados incompletos`,
          suggestions: ['Remover turmas inválidas', 'Corrigir dados manualmente'] 
        }
      }
    }

    if (key === 'alunos') {
      if (!Array.isArray(value)) {
        return { 
          isValid: false, 
          issue: 'Alunos deve ser um array',
          suggestions: ['Converter para array', 'Resetar alunos'] 
        }
      }
      
      const invalidAlunos = value.filter(a => !a?.id || !a?.nome || !a?.turmaId)
      if (invalidAlunos.length > 0) {
        return { 
          isValid: false, 
          issue: `${invalidAlunos.length} alunos com dados incompletos`,
          suggestions: ['Remover alunos inválidos', 'Corrigir dados manualmente'] 
        }
      }
    }

    if (key === 'atividades') {
      if (!Array.isArray(value)) {
        return { 
          isValid: false, 
          issue: 'Atividades deve ser um array',
          suggestions: ['Converter para array', 'Resetar atividades'] 
        }
      }
      
      const invalidAtividades = value.filter(a => !a?.id || !a?.nome || !a?.tipo)
      if (invalidAtividades.length > 0) {
        return { 
          isValid: false, 
          issue: `${invalidAtividades.length} atividades com dados incompletos`,
          suggestions: ['Remover atividades inválidas', 'Corrigir dados manualmente'] 
        }
      }
    }

    if (key === 'chamadas') {
      if (!Array.isArray(value)) {
        return { 
          isValid: false, 
          issue: 'Chamadas deve ser um array',
          suggestions: ['Converter para array', 'Resetar chamadas'] 
        }
      }
      
      const invalidChamadas = value.filter(c => !c?.id || !c?.turmaId || !c?.atividadeId)
      if (invalidChamadas.length > 0) {
        return { 
          isValid: false, 
          issue: `${invalidChamadas.length} chamadas com dados incompletos`,
          suggestions: ['Remover chamadas inválidas', 'Resetar todas as chamadas'] 
        }
      }
    }

    return { isValid: true }
  }

  const runDiagnostics = async () => {
    setLoading(true)
    try {
      if (typeof window !== 'undefined' && window.spark?.kv) {
        const keys = await window.spark.kv.keys()
        const results: DataDiagnostic[] = []

        for (const key of keys) {
          try {
            const value = await window.spark.kv.get(key)
            const validation = validateData(key, value)

            results.push({
              key,
              value,
              type: Array.isArray(value) ? `array(${value.length})` : typeof value,
              isValid: validation.isValid,
              issue: validation.issue,
              suggestions: validation.suggestions
            })
          } catch (error) {
            results.push({
              key,
              value: null,
              type: 'error',
              isValid: false,
              issue: 'Erro ao ler dados',
              suggestions: ['Remover chave corrompida']
            })
          }
        }

        setDiagnostics(results.sort((a, b) => {
          // Priorizar problemas
          if (!a.isValid && b.isValid) return -1
          if (a.isValid && !b.isValid) return 1
          return a.key.localeCompare(b.key)
        }))
      }
    } catch (error) {
      toast.error('Erro ao executar diagnósticos')
    } finally {
      setLoading(false)
    }
  }

  const fixCorruptedData = async (key: string, action: 'reset' | 'remove' | 'clean') => {
    try {
      switch (action) {
        case 'reset':
          if (key === 'turmas') {
            await setTurmas([])
            toast.success('Turmas resetadas')
          } else if (key === 'alunos') {
            await setAlunos([])
            toast.success('Alunos resetados')
          } else if (key === 'professores') {
            await setProfessores([])
            toast.success('Professores resetados')
          } else if (key === 'atividades') {
            await setAtividades([])
            toast.success('Atividades resetadas')
          } else if (key === 'chamadas') {
            await setChamadas([])
            toast.success('Chamadas resetadas')
          } else if (key === 'pontuacoes') {
            await setPontuacoes([])
            toast.success('Pontuações resetadas')
          }
          break
          
        case 'remove':
          await window.spark.kv.delete(key)
          toast.success(`Chave ${key} removida`)
          break
          
        case 'clean':
          const value = await window.spark.kv.get(key)
          if (Array.isArray(value)) {
            let cleanedData = []
            
            if (key === 'turmas') {
              cleanedData = value.filter(t => t?.id && t?.nome && t?.serie)
              await setTurmas(cleanedData)
            } else if (key === 'alunos') {
              cleanedData = value.filter(a => a?.id && a?.nome && a?.turmaId)
              await setAlunos(cleanedData)
            } else if (key === 'atividades') {
              cleanedData = value.filter(a => a?.id && a?.nome && a?.tipo)
              await setAtividades(cleanedData)
            } else if (key === 'chamadas') {
              cleanedData = value.filter(c => c?.id && c?.turmaId && c?.atividadeId)
              await setChamadas(cleanedData)
            }
            
            toast.success(`${value.length - cleanedData.length} itens inválidos removidos de ${key}`)
          }
          break
      }
      
      await runDiagnostics()
    } catch (error) {
      toast.error('Erro ao corrigir dados')
    }
  }

  const autoFixAllIssues = async () => {
    setAutoFixing(true)
    try {
      const issues = diagnostics.filter(d => !d.isValid)
      
      for (const issue of issues) {
        if (issue.key.match(/(turmas|alunos|professores|atividades|chamadas|pontuacoes)/)) {
          if (issue.issue?.includes('deve ser um array')) {
            await fixCorruptedData(issue.key, 'reset')
          } else if (issue.issue?.includes('dados incompletos')) {
            await fixCorruptedData(issue.key, 'clean')
          }
        } else {
          await fixCorruptedData(issue.key, 'remove')
        }
      }
      
      toast.success(`${issues.length} problemas corrigidos automaticamente`)
      await runDiagnostics()
    } catch (error) {
      toast.error('Erro na correção automática')
    } finally {
      setAutoFixing(false)
    }
  }

  useEffect(() => {
    runDiagnostics()
    toast.info('Sistema de diagnóstico carregado. Use as abas para navegar entre as funcionalidades.')
  }, [])

  const validCount = diagnostics.filter(d => d.isValid).length
  const invalidCount = diagnostics.filter(d => !d.isValid).length

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Bug className="w-8 h-8 text-primary" />
          <div>
            <h1 className="text-2xl font-bold text-foreground">Diagnóstico de Dados</h1>
            <p className="text-muted-foreground">Verifique e corrija problemas nos dados do sistema</p>
          </div>
        </div>
        
        {invalidCount > 0 && (
          <Button 
            onClick={autoFixAllIssues}
            disabled={autoFixing || loading}
            className="gap-2"
          >
            <Wrench className={`w-4 h-4 ${autoFixing ? 'animate-spin' : ''}`} />
            {autoFixing ? 'Corrigindo...' : 'Corrigir Tudo'}
          </Button>
        )}
      </div>

      <Tabs defaultValue="repair" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="repair">Reparo Automático</TabsTrigger>
          <TabsTrigger value="backup">Backup & Restauração</TabsTrigger>
          <TabsTrigger value="diagnostics">Diagnósticos Avançados</TabsTrigger>
        </TabsList>
        
        <TabsContent value="repair" className="space-y-6">
          <DataRepair />
        </TabsContent>
        
        <TabsContent value="backup" className="space-y-6">
          <DataBackup />
        </TabsContent>
        
        <TabsContent value="diagnostics" className="space-y-6">
          {invalidCount > 0 && (
            <Alert className="border-destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                {invalidCount} problema(s) encontrado(s) nos dados. 
                Use o botão "Corrigir Tudo" para resolver automaticamente ou corrija individualmente.
              </AlertDescription>
            </Alert>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <Database className="w-5 h-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">Total de Chaves</p>
                    <p className="text-2xl font-bold">{diagnostics.length}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-green-600" />
                  <div>
                    <p className="text-sm text-muted-foreground">Dados Válidos</p>
                    <p className="text-2xl font-bold text-green-600">{validCount}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-destructive" />
                  <div>
                    <p className="text-sm text-muted-foreground">Problemas</p>
                    <p className="text-2xl font-bold text-destructive">{invalidCount}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Detalhes dos Dados</CardTitle>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={runDiagnostics}
                  disabled={loading}
                >
                  <RefreshCcw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                  Atualizar
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="text-center py-8">
                  <RefreshCcw className="w-8 h-8 animate-spin mx-auto mb-2 text-muted-foreground" />
                  <p className="text-muted-foreground">Analisando dados...</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {diagnostics.map((diagnostic, index) => (
                    <div key={index} className={`border rounded-lg p-4 ${!diagnostic.isValid ? 'border-destructive/50 bg-destructive/5' : ''}`}>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <code className="bg-muted px-2 py-1 rounded text-sm font-mono">{diagnostic.key}</code>
                          <Badge variant={diagnostic.isValid ? 'default' : 'destructive'}>
                            {diagnostic.type}
                          </Badge>
                          {!diagnostic.isValid && (
                            <Badge variant="outline" className="text-destructive">
                              {diagnostic.issue}
                            </Badge>
                          )}
                        </div>
                        
                        {!diagnostic.isValid && (
                          <div className="flex gap-2">
                            {diagnostic.suggestions?.includes('Limpar dados inválidos') && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => fixCorruptedData(diagnostic.key, 'clean')}
                                className="text-orange-600"
                              >
                                <Wrench className="w-4 h-4 mr-1" />
                                Limpar
                              </Button>
                            )}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => fixCorruptedData(diagnostic.key, 'reset')}
                              className="text-blue-600"
                            >
                              <RefreshCcw className="w-4 h-4 mr-1" />
                              Resetar
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => fixCorruptedData(diagnostic.key, 'remove')}
                              className="text-destructive"
                            >
                              <Trash className="w-4 h-4 mr-1" />
                              Remover
                            </Button>
                          </div>
                        )}
                      </div>
                      
                      {diagnostic.suggestions && diagnostic.suggestions.length > 0 && (
                        <div className="mb-2">
                          <p className="text-xs text-muted-foreground mb-1">Sugestões:</p>
                          <div className="flex gap-1 flex-wrap">
                            {diagnostic.suggestions.map((suggestion, i) => (
                              <Badge key={i} variant="secondary" className="text-xs">
                                {suggestion}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      <Separator className="my-2" />
                      
                      <div className="text-sm">
                        <p className="text-muted-foreground mb-1">Valor:</p>
                        <pre className="bg-muted p-2 rounded text-xs overflow-auto max-h-32 font-mono">
                          {typeof diagnostic.value === 'object' 
                            ? JSON.stringify(diagnostic.value, null, 2)
                            : String(diagnostic.value)
                          }
                        </pre>
                      </div>
                    </div>
                  ))}
                  
                  {diagnostics.length === 0 && (
                    <div className="text-center py-8">
                      <Database className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                      <h3 className="text-lg font-medium mb-2">Nenhum dado encontrado</h3>
                      <p className="text-muted-foreground">
                        O sistema não possui dados armazenados
                      </p>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Resumo de dados por categoria */}
          {diagnostics.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Resumo por Categoria</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {['turmas', 'alunos', 'professores', 'atividades', 'chamadas', 'pontuacoes'].map(category => {
                    const categoryData = diagnostics.find(d => d.key === category)
                    const count = categoryData && Array.isArray(categoryData.value) ? categoryData.value.length : 0
                    const isValid = categoryData?.isValid ?? true
                    
                    return (
                      <div key={category} className="text-center p-3 border rounded-lg">
                        <p className="text-sm text-muted-foreground capitalize">{category}</p>
                        <p className={`text-xl font-bold ${isValid ? 'text-foreground' : 'text-destructive'}`}>
                          {count}
                        </p>
                        {!isValid && (
                          <p className="text-xs text-destructive">Com problemas</p>
                        )}
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}