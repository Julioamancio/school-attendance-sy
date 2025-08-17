import { useKV } from '@github/spark/hooks'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Bug } from '@phosphor-icons/react'
import { toast } from 'sonner'

export function DebugInfo() {
  const [chamadas] = useKV('chamadas', [])

  const showDebugInfo = () => {
    console.log('=== DEBUG CHAMADAS ===')
    console.log('Total de registros de chamada:', Array.isArray(chamadas) ? chamadas.length : 0)
    console.log('Dados das chamadas:', chamadas)
    
    if (Array.isArray(chamadas)) {
      // Contar registros por tipo
      const porTipo = chamadas.reduce((acc: any, chamada: any) => {
        const tipo = chamada?.tipo || 'indefinido'
        acc[tipo] = (acc[tipo] || 0) + 1
        return acc
      }, {})
      console.log('Registros por tipo:', porTipo)
      
      // Contar registros por atividade
      const porAtividade = chamadas.reduce((acc: any, chamada: any) => {
        const atividade = chamada?.atividadeId || 'indefinido'
        acc[atividade] = (acc[atividade] || 0) + 1
        return acc
      }, {})
      console.log('Registros por atividade:', porAtividade)
      
      // Contar presenças vs ausências
      const presencas = chamadas.filter((c: any) => c?.presente).length
      const ausencias = chamadas.filter((c: any) => c?.presente === false).length
      console.log('Presenças:', presencas, 'Ausências:', ausencias)
      
      // Sessões únicas (atividade + data)
      const sessoes = new Set()
      chamadas.forEach((c: any) => {
        if (c?.atividadeId && c?.data) {
          sessoes.add(`${c.atividadeId}-${c.data}`)
        }
      })
      console.log('Sessões únicas de chamada:', sessoes.size)
    }
    
    toast.info(
      'Informações de debug exibidas no console do navegador',
      {
        icon: <Bug className="h-4 w-4" />
      }
    )
  }

  return (
    <Card className="border-blue-200 bg-blue-50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-blue-800">
          <Bug className="h-5 w-5" />
          Debug do Sistema
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Button 
          onClick={showDebugInfo}
          variant="outline"
          size="sm"
          className="flex items-center gap-2"
        >
          <Bug className="h-4 w-4" />
          Mostrar Info de Debug
        </Button>
      </CardContent>
    </Card>
  )
}