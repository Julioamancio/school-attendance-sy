# Fix Summary: SelectItem Value Props

## Issue Fixed
The error "A <Select.Item /> must have a value prop that is not an empty string" was occurring because SelectItem components were using empty strings or potentially undefined values.

## Changes Made

### 1. TurmasPage.tsx
- Fixed professor SelectItem to ensure value is never empty: `value={professor.id || `prof-${professor.nome}`}`

### 2. AtividadesPage.tsx
- Fixed turma SelectItem: `value={turma.id || `turma-${turma.nome}`}`

### 3. AlunosPage.tsx
- Fixed turma SelectItems in both form and filter selects: `value={turma.id || `turma-${turma.nome}`}`

### 4. ChamadaPage.tsx
- Fixed atividade SelectItem: `value={atividade.id || `atividade-${atividade.nome}`}`

### 5. ImportExcelDialog.tsx
- Fixed turma SelectItem: `value={turma.id || `turma-${turma.nome}`}`

### 6. BackupPage.tsx
- Fixed empty string value: Changed `<SelectItem value="">` to `<SelectItem value="all">`
- Fixed turma SelectItem: `value={turma.id || `turma-${turma.nome}`}`
- Updated logic to check for 'all' instead of empty string

### 7. ResultadosPage.tsx
- Fixed turma SelectItem: `value={turma.id || `turma-${turma.nome}`}`
- Fixed atividade SelectItem: `value={atividade.id || `atividade-${atividade.nome}`}`

### 8. ParticipacaoAutomatica.tsx
- Fixed atividade SelectItem: `value={atividade.id || `atividade-${atividade.nome}`}`

## Result
All SelectItem components now have non-empty string values, which should resolve the React Select error.