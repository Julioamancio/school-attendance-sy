import { useEffect, useState } from 'react'
import { useKV } from '@github/spark/hooks'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Bug, Database, RefreshCcw, CheckCircle, AlertTriangle } from '@phosphor-icons/react'
import { toast } from 'sonner'

interface DataDiagnostic {
  key: string
  value: any
  type: string
  isValid: boolean
  issue?: string
}

export function DataDiagnostics() {
  const [diagnostics, setDiagnostics] = useState<DataDiagnostic[]>([])
  const [loading, setLoading] = useState(true)
  const [, setTurmas] = useKV('turmas', [])
  const [, setAlunos] = useKV('alunos', [])
  const [, setProfessores] = useKV('professores', [])
  const [, setAtividades] = useKV('atividades', [])

  const runDiagnostics = async () => {
    setLoading(true)
    try {
      if (typeof window !== 'undefined' && window.spark?.kv) {
        const keys = await window.spark.kv.keys()
        const results: DataDiagnostic[] = []

        for (const key of keys) {
          try {
            const value = await window.spark.kv.get(key)
            let isValid = true
            let issue = ''

            // Verificar se o valor é válido
            if (value === undefined || value === null) {
              isValid = false
              issue = 'Valor nulo ou indefinido'
            } else if (typeof value === 'string' && value.trim() === '') {
              isValid = false
              issue = 'String vazia'
            } else if (Array.isArray(value) && value.some(item => !item || typeof item !== 'object')) {
              isValid = false
              issue = 'Array contém itens inválidos'
            }

            results.push({
              key,
              value,
              type: Array.isArray(value) ? 'array' : typeof value,
              isValid,
              issue
            })
          } catch (error) {
            results.push({
              key,
              value: null,
              type: 'error',
              isValid: false,
              issue: 'Erro ao ler dados'
            })
          }
        }

        setDiagnostics(results)
      }
    } catch (error) {
      toast.error('Erro ao executar diagnósticos')
    } finally {
      setLoading(false)
    }
  }

  const fixCorruptedData = async (key: string) => {
    try {
      if (key.includes('turmas')) {
        await setTurmas([])
        toast.success('Dados de turmas resetados')
      } else if (key.includes('alunos')) {
        await setAlunos([])
        toast.success('Dados de alunos resetados')
      } else if (key.includes('professores')) {
        await setProfessores([])
        toast.success('Dados de professores resetados')
      } else if (key.includes('atividades')) {
        await setAtividades([])
        toast.success('Dados de atividades resetados')
      } else {
        await window.spark.kv.delete(key)
        toast.success(`Chave ${key} removida`)
      }
      
      await runDiagnostics()
    } catch (error) {
      toast.error('Erro ao corrigir dados')
    }
  }

  useEffect(() => {
    runDiagnostics()
  }, [])

  const validCount = diagnostics.filter(d => d.isValid).length
  const invalidCount = diagnostics.filter(d => !d.isValid).length

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Bug className="w-8 h-8 text-primary" />
        <div>
          <h1 className="text-2xl font-bold text-foreground">Diagnóstico de Dados</h1>
          <p className="text-muted-foreground">Verifique a integridade dos dados do sistema</p>
        </div>
      </div>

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
                <div key={index} className="border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <code className="bg-muted px-2 py-1 rounded text-sm">{diagnostic.key}</code>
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
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => fixCorruptedData(diagnostic.key)}
                        className="text-destructive"
                      >
                        Corrigir
                      </Button>
                    )}
                  </div>
                  
                  <Separator className="my-2" />
                  
                  <div className="text-sm">
                    <p className="text-muted-foreground mb-1">Valor:</p>
                    <pre className="bg-muted p-2 rounded text-xs overflow-auto max-h-32">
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
    </div>
  )
}