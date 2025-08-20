// Utilitário para resetar dados em caso de problemas
export const resetAllData = async () => {
  if (typeof window !== 'undefined' && window.spark?.kv) {
    const keys = await window.spark.kv.keys()
    
    // Remove dados corrompidos mas mantém configurações básicas
    const keysToDelete = keys.filter(key => 
      !key.includes('logo_url') && 
      !key.includes('nome_instituicao') &&
      !key.includes('descricao_instituicao') &&
      !key.includes('current_user')
    )
    
    for (const key of keysToDelete) {
      await window.spark.kv.delete(key)
    }
    
    return true
  }
  return false
}

export const resetSpecificData = async (dataType: string) => {
  if (typeof window !== 'undefined' && window.spark?.kv) {
    const keys = await window.spark.kv.keys()
    const keysToDelete = keys.filter(key => key.includes(dataType))
    
    for (const key of keysToDelete) {
      await window.spark.kv.delete(key)
    }
    
    return true
  }
  return false
}