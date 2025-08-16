import { useKV } from '@github/spark/hooks'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
export function DataCleanup() {


          return chamada && 
                 typeof chamada.presencas === 'object' 

  const limparDadosInconsistentes = () => {
    const chamadasValidas = Array.isArray(chamadas) 
      ? chamadas.filter((chamada: any) => {
          return chamada && 
                 chamada.presencas && 
                 typeof chamada.presencas === 'object' &&
                 Object.keys(chamada.presencas).length > 0
        })
      : []

      : []
    console.log('=== DADOS INCONSISTENTES ===')
   

      'Detalhes dos dados inconsistentes no console',
        icon: <Info className="h-4 w-4" /
    )

    ? chamadas.filter((chamada: any) => {
               !chamada.presencas || 
               
    : 0

      <Card className="border-green-2
          <Card
   

          
          </p>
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
        <Button 
          onClick={limparDadosInconsistentes}
          variant="outline"
          size="sm"
          className="flex items-center gap-2"
        >
          <Trash2 className="h-4 w-4" />
          Limpar Dados Inconsistentes
        </Button>
      </CardContent>
    </Card>
  )
}            className="flex items-center gap-2"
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