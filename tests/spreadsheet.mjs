import assert from 'node:assert/strict';
import {makeXlsx,parseSheetResponse,parseTsv} from '../spreadsheet.mjs';
import {writeFileSync} from 'node:fs';
assert.deepEqual(parseSheetResponse('[[ "Nome", "Valor"], ["A", 12]]'),[['Nome','Valor'],['A','12']]);
assert.throws(()=>parseSheetResponse('{"not":"table"}'));
const x=makeXlsx(parseTsv('Nome\tNota\tMédia\nÁlvaro\t8,5\t=AVERAGE(B2:B2)\nTeste\t0\t=WEBSERVICE("https://example.com")'));
const contents=new TextDecoder().decode(x);
assert.match(contents,/<f>AVERAGE\(B2:B2\)<\/f>/);
assert.match(contents,/<v>8.5<\/v>/);
assert.doesNotMatch(contents,/<f>WEBSERVICE/);
assert.match(contents,/Álvaro/);
writeFileSync('/tmp/jarvis-test.xlsx',x);
console.log('OK: valid spreadsheet structure, decimal, accents, formulas and blocked external formulas');
const {parseWorkbookResponse}=await import('../spreadsheet.mjs');
for(const type of ['bar','line','pie']){
 const result=parseWorkbookResponse(JSON.stringify({title:'Controle',rows:[['Mês','Receitas (R$)','Despesas (R$)'],['Janeiro',1200,500],['Fevereiro',2000,800],['TOTAL','=SUM(B2:B3)','=SUM(C2:C3)']],chart:{type,category:0,series:[1,2],title:'Resumo'}}),'com gráfico');
 assert.equal(result.chart.endRow,3);
 const bytes=makeXlsx(result.rows,result);
 const ooxml=new TextDecoder().decode(bytes);
 assert.match(ooxml,/<c r="B2" s="2"><v>1200<\/v>/);
 assert.match(ooxml,/Planilha!\$A\$2:\$A\$3/);
 assert.match(ooxml,new RegExp('<c:'+type+'Chart>'));
 writeFileSync('/tmp/jarvis-'+type+'.xlsx',bytes);
}
assert.equal(parseWorkbookResponse('{"rows":[["A","B"],["a",2]],"chart":{"category":99,"series":[1]}}').chart,null);
console.log('OK: bar, line and pie charts, chart range excludes totals, currency formatting and invalid chart validation');
const {localWorkbook}=await import('../spreadsheet.mjs');
for(const [kind,q] of [['budget','controle mensal janeiro receita de 4000 despesa de 2000'],['grades','29 alunos com 4 notas'],['stock','40 produtos'],['sales','30 vendas']]){
 const p=localWorkbook(kind,q);
 const verified=parseWorkbookResponse(JSON.stringify(p),q);
 assert.equal(verified.sheets.length,2);
 writeFileSync('/tmp/jarvis-'+kind+'-v3.xlsx',makeXlsx(p.rows,p));
 if(kind==='grades'){assert.equal(p.rows.length,30);assert.match(p.rows[1][5],/AVERAGE\(B2:E2\)/)}
 if(kind==='budget'){assert.equal(p.sheets[1].rows[1][4],'4000');assert.match(p.rows[1][1],/SUMIF\('Lançamentos'!/)}
}
assert.throws(()=>parseWorkbookResponse(JSON.stringify({sheets:[{name:'Teste',rows:[['A','B'],['x',"=SUM('Inexistente'!A1)"]]}]})));
console.log('OK: multi-sheet local builders, user-specified row counts, recognized amounts, cross-sheet references and validation');
