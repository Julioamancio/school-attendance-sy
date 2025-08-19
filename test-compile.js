// Simple syntax validation test
const fs = require('fs');
const path = require('path');

function testSyntax(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    
    // Basic JSX balance check
    const openBraces = (content.match(/{/g) || []).length;
    const closeBraces = (content.match(/}/g) || []).length;
    const openParens = (content.match(/\(/g) || []).length;
    const closeParens = (content.match(/\)/g) || []).length;
    
    console.log(`Testing ${path.basename(filePath)}:`);
    console.log(`  Braces: ${openBraces} open, ${closeBraces} close`);
    console.log(`  Parens: ${openParens} open, ${closeParens} close`);
    
    if (openBraces !== closeBraces) {
      console.error(`  ❌ Unbalanced braces in ${filePath}`);
      return false;
    }
    
    if (openParens !== closeParens) {
      console.error(`  ❌ Unbalanced parentheses in ${filePath}`);
      return false;
    }
    
    console.log(`  ✅ Basic syntax check passed`);
    return true;
  } catch (error) {
    console.error(`  ❌ Error reading ${filePath}:`, error.message);
    return false;
  }
}

// Test main files
const filesToTest = [
  './src/components/chamada/ChamadaPage.tsx',
  './src/components/dashboard/Dashboard.tsx',
  './src/App.tsx'
];

let allPassed = true;
filesToTest.forEach(file => {
  if (!testSyntax(file)) {
    allPassed = false;
  }
});

console.log(allPassed ? '\n🎉 All syntax tests passed!' : '\n❌ Some tests failed!');
process.exit(allPassed ? 0 : 1);