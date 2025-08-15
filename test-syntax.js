// Simple syntax test
const fs = require('fs');

try {
  const content = fs.readFileSync('/workspaces/spark-template/src/components/chamada/ChamadaPage.tsx', 'utf8');
  
  // Count opening and closing braces
  let openBraces = 0;
  let closeBraces = 0;
  let openParens = 0;
  let closeParens = 0;
  let openSquare = 0;
  let closeSquare = 0;
  
  for (let i = 0; i < content.length; i++) {
    const char = content[i];
    switch (char) {
      case '{': openBraces++; break;
      case '}': closeBraces++; break;
      case '(': openParens++; break;
      case ')': closeParens++; break;
      case '[': openSquare++; break;
      case ']': closeSquare++; break;
    }
  }
  
  console.log('Brace analysis:');
  console.log('{ count:', openBraces);
  console.log('} count:', closeBraces);
  console.log('( count:', openParens);
  console.log(') count:', closeParens);
  console.log('[ count:', openSquare);
  console.log('] count:', closeSquare);
  
  if (openBraces !== closeBraces) {
    console.log('ERROR: Mismatched braces!');
  }
  if (openParens !== closeParens) {
    console.log('ERROR: Mismatched parentheses!');
  }
  if (openSquare !== closeSquare) {
    console.log('ERROR: Mismatched square brackets!');
  }
  
} catch (error) {
  console.error('Error:', error.message);
}