import { useEffect, useRef } from 'react'

/**
 * Hook para forçar sincronização de dados no KV quando detectar mudanças
 */
export function usePersistentSync<T>(
  key: string, 
  data: T, 
  setData: (data: T) => void
) {
  const lastSyncRef = useRef<string>('')
  const syncTimeoutRef = useRef<NodeJS.Timeout>()

  useEffect(() => {
    // Limpar timeout anterior
    if (syncTimeoutRef.current) {
      clearTimeout(syncTimeoutRef.current)
    }

    // Calcular hash simples dos dados para detectar mudanças
    const dataHash = JSON.stringify(data)
    
    // Se os dados mudaram, forçar sincronização
    if (dataHash !== lastSyncRef.current && Array.isArray(data) && data.length > 0) {
      lastSyncRef.current = dataHash
      
      console.log(`🔄 SINCRONIZAÇÃO AUTOMÁTICA [${key}]:`, {
        itens: data.length,
        hash: dataHash.substring(0, 20) + '...'
      })
      
      // Debounce para evitar muitas chamadas
      syncTimeoutRef.current = setTimeout(async () => {
        try {
          await spark.kv.set(key, data)
          
          // Verificar se foi realmente salvo
          const verificacao = await spark.kv.get(key)
          
          if (Array.isArray(verificacao) && verificacao.length === (data as any[]).length) {
            console.log(`✅ SINCRONIZAÇÃO CONFIRMADA [${key}]: ${verificacao.length} itens`)
          } else {
            console.warn(`⚠️ SINCRONIZAÇÃO FALHOU [${key}]: esperado ${(data as any[]).length}, obtido ${Array.isArray(verificacao) ? verificacao.length : 'N/A'}`)
            
            // Tentar novamente após um delay
            setTimeout(async () => {
              try {
                await spark.kv.set(key, data)
                console.log(`🔄 TENTATIVA DE RESINC [${key}] CONCLUÍDA`)
              } catch (error) {
                console.error(`❌ ERRO NA RESINC [${key}]:`, error)
              }
            }, 1000)
          }
        } catch (error) {
          console.error(`❌ ERRO NA SINCRONIZAÇÃO [${key}]:`, error)
        }
      }, 500) // Aguardar 500ms antes de sincronizar
    }

    // Cleanup
    return () => {
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current)
      }
    }
  }, [data, key, setData])

  // Função para forçar sincronização manual
  const forceSyncNow = async () => {
    try {
      console.log(`💾 SINCRONIZAÇÃO FORÇADA [${key}]:`, Array.isArray(data) ? data.length : typeof data)
      await spark.kv.set(key, data)
      
      const verificacao = await spark.kv.get(key)
      console.log(`📋 VERIFICAÇÃO [${key}]:`, Array.isArray(verificacao) ? verificacao.length : typeof verificacao)
      
      return true
    } catch (error) {
      console.error(`❌ ERRO NA SINCRONIZAÇÃO FORÇADA [${key}]:`, error)
      return false
    }
  }

  return { forceSyncNow }
}