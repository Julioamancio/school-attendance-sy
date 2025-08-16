import { useKV } from '@github/spark/hooks'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Bug } from '@phosphor-icons/react'
import { toast } from 'sonner'

export function DebugInfo() {
  const [chamadas] = useKV('chamadas', [])

  const showDebugInfo = () => {
    console.log('=== DEBUG CHAMADAS ===')
    console.log('Total de chamadas:', Array.isArray(chamadas) ? chamadas.length : 0)
    console.log('Dados das chamadas:', chamadas)
    
    if (Array.isArray(chamadas)) {
      const chamadasValidas = chamadas.filter((chamada: any) => {
        return chamada && 
               chamada.presencas && 
               typeof chamada.presencas === 'object' &&
               Object.keys(chamada.presencas).length > 0
      })
      console.log('Chamadas válidas:', chamadasValidas.length)
      console.log('Chamadas válidas detalhes:', chamadasValidas)
      
      const chamadasInvalidas = chamadas.filter((chamada: any) => {
        return !chamada || 
               !chamada.presencas || 
               typeof chamada.presencas !== 'object' ||
               Object.keys(chamada.presencas).length === 0
      })
      console.log('Chamadas inválidas:', chamadasInvalidas.length)
      console.log('Chamadas inválidas detalhes:', chamadasInvalidas)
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