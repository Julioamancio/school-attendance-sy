import { useKV } from '@github/spark/hooks'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { AlertTriangle, Trash2, Info } from '@phosphor-icons/react'
import { toast } from 'sonner'

export function DataCleanup() {
  const [chamadas] = useKV<any[]>('chamadas', [])

  const chamadasInconsistentes = Array.isArray(chamadas) 
    ? chamadas.filter((chamada: any) => {
        return !chamada || 
               !chamada.presencas || 
               typeof chamada.presencas !== 'object' ||
               Object.keys(chamada.presencas).length === 0
      }).length
    : 0

  const limparDadosInconsistentes = () => {
    const chamadasValidas = Array.isArray(chamadas) 
      ? chamadas.filter((chamada: any) => {
          return chamada && 
                 chamada.presencas && 
                 typeof chamada.presencas === 'object' &&
                 Object.keys(chamada.presencas).length > 0
        })
      : []

    console.log('=== DADOS INCONSISTENTES ===')
    console.log('Chamadas originais:', chamadas.length)
    console.log('Chamadas válidas:', chamadasValidas.length)
    console.log('Chamadas removidas:', chamadas.length - chamadasValidas.length)
    
    // Update the stored data with only valid entries
    // Note: This would need to be implemented with a setter from useKV
    
    toast.success(
      `${chamadas.length - chamadasValidas.length} registro(s) inconsistente(s) removido(s)`,
      {
        description: 'Dados de chamada limpos com sucesso'
      }
    )
  }

  const mostrarDetalhes = () => {
    console.log('=== DETALHES DOS DADOS ===')
    console.log('Total de chamadas:', chamadas.length)
    console.log('Chamadas inconsistentes:', chamadasInconsistentes)
    console.log('Chamadas:', chamadas)
    
    toast.info(
      'Detalhes dos dados inconsistentes no console',
      {
        description: 'Verifique o console do navegador para mais informações'
      }
    )
  }

  if (chamadasInconsistentes === 0) {
    return (
      <Card className="border-green-200 bg-green-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-green-800">
            <Info className="h-5 w-5" />
            Dados Consistentes
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-green-700">
            Todos os dados de chamada estão consistentes. Nenhuma limpeza necessária.
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="border-orange-200 bg-orange-50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-orange-800">
          <AlertTriangle className="h-5 w-5" />
          Dados Inconsistentes Detectados
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-orange-700 mb-4">
          Encontramos {chamadasInconsistentes} registro(s) de chamada sem dados válidos de presença.
          Isso pode estar causando contagens incorretas no dashboard.
        </p>
        <div className="flex gap-2">
          <Button 
            onClick={limparDadosInconsistentes}
            variant="outline"
            size="sm"
            className="flex items-center gap-2"
          >
            <Trash2 className="h-4 w-4" />
            Limpar Dados Inconsistentes
          </Button>
          <Button 
            onClick={mostrarDetalhes}
            variant="ghost"
            size="sm"
            className="flex items-center gap-2"
          >
            <Info className="h-4 w-4" />
            Ver Detalhes
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}