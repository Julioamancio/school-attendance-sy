
const fs = require('fs');

try {
  const content = fs.readFileSync('./src/components/resultados/ResultadosPage.tsx', 'utf8');
  console.log('File read successfully');






  console.error('Error reading file:', error.message);
}