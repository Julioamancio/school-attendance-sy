// Simple test to check if TypeScript compilation works
import('./src/components/chamada/ChamadaPage.tsx')
  .then(() => console.log('✅ ChamadaPage compiles successfully'))
  .catch(err => console.error('❌ Compilation error:', err.message))