import { useKV } from '@github/spark/hooks'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { AlertTriangle, Trash2, Info } from '@phosphor-icons/react'
import { toast } from 'sonner'

export function DataCleanup() {
  const [chamadas, setChamadas] = useKV('chamadas', [])

  const limparDadosInconsistentes = () => {
    const chamadasValidas = Array.isArray(chamadas) 
      ? chamadas.filter((chamada: any) => {
          return chamada && 
                 chamada.presencas && 
                 typeof chamada.presencas === 'object' &&
                 Object.keys(chamada.presencas).length > 0
        })
      : []

    const removidas = Array.isArray(chamadas) ? chamadas.length - chamadasValidas.length : 0
    setChamadas(chamadasValidas)
    
    toast.success(
      `${removidas} registro(s) de chamada inconsistente(s) foram removido(s)`,
      {
        icon: <Trash2 className="h-4 w-4" />
      }
    )
  }

  const mostrarDetalhes = () => {
    const chamadasInconsistentes = Array.isArray(chamadas) 
      ? chamadas.filter((chamada: any) => {
          return !chamada || 
                 !chamada.presencas || 
                 typeof chamada.presencas !== 'object' ||
                 Object.keys(chamada.presencas).length === 0
        })
      : []

    console.log('=== DADOS INCONSISTENTES ===')
    console.log('Total de chamadas:', Array.isArray(chamadas) ? chamadas.length : 0)
    console.log('Chamadas inconsistentes:', chamadasInconsistentes.length)
    console.log('Detalhes das inconsistentes:', chamadasInconsistentes)
    
    toast.info(
      'Detalhes dos dados inconsistentes no console',
      {
        icon: <Info className="h-4 w-4" />
      }
    )
  }

  const chamadasInconsistentes = Array.isArray(chamadas) 
    ? chamadas.filter((chamada: any) => {
        return !chamada || 
               !chamada.presencas || 
               typeof chamada.presencas !== 'object' ||
               Object.keys(chamada.presencas).length === 0
      }).length
    : 0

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
            Todos os dados de chamada estão consistentes.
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
            Limpar Dados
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