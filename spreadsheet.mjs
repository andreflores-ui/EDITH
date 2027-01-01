// Small, dependency-free XLSX writer. Untrusted strings never become external-link formulas.
const enc=new TextEncoder();
const xml=s=>String(s).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g,'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const decl='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const nsrel='http://schemas.openxmlformats.org/package/2006/relationships';
function validate(rows){
 if(!Array.isArray(rows)||!rows.length||rows.length>1000||!rows.every(r=>Array.isArray(r)&&r.length<=50&&r.every(v=>v==null||typeof v==='string'&&v.length<=2000||typeof v==='number'&&Number.isFinite(v))))throw Error('Dados inválidos: use até 1.000 linhas e 50 colunas.');
 if(!rows[0].some(v=>v!=null&&String(v).trim()))throw Error('Informe os nomes das colunas na primeira linha.');
 return rows.map(r=>r.map(v=>v==null?'':String(v).replace(/[\t\r\n]/g,' ')));
}
export function parseSheetResponse(text){
 try{return validate(JSON.parse(text.trim().replace(/^\x60\x60\x60(?:json)?\s*/i,'').replace(/\s*\x60\x60\x60$/,'')))}
 catch{throw Error('A IA não devolveu uma tabela válida.')}
}
export function parseTsv(text){return validate(text.replace(/\r\n?/g,'\n').split('\n').map(r=>r.split('\t')))}
// No DDE, strings other than empty string, sheet references, names, links or arbitrary functions.
function safeFormula(v){
 if(!v.startsWith('=')||v.length>300)return false;
 const expr=v.slice(1);
 const stripped=expr.replace(/""/g,'').replace(/\b(?:SUM|AVERAGE|COUNT|MIN|MAX|IF|ROUND)\s*(?=\()/gi,'').replace(/\$?[A-Z]{1,2}\$?[1-9]\d{0,3}\b/gi,'');
 return /^[0-9+\-*/().,:<>=\s%]*$/.test(stripped)&&/[A-Z]/i.test(expr)&&!/[!\[\]{}|"'&]/.test(expr.replace(/""/g,''));
}
function column(i){let s='';for(i++;i;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;return s}
function cell(raw,c,r,format=0){
 const address=column(c)+r,style=r===1?' s="1"':format?' s="'+format+'"':'';

 if(r>1&&safeFormula(raw))return '<c r="'+address+'"'+style+'><f>'+xml(raw.slice(1))+'</f></c>';
 if(r>1&&/^-?(?:0|[1-9]\d*)(?:[.,]\d+)?$/.test(raw)&&Number.isFinite(Number(raw.replace(',','.'))))return '<c r="'+address+'"'+style+'><v>'+Number(raw.replace(',','.'))+'</v></c>';
 return '<c r="'+address+'"'+style+' t="inlineStr"><is><t xml:space="preserve">'+xml(raw)+'</t></is></c>';
}
const crcTable=Uint32Array.from({length:256},(_,i)=>{for(let j=0;j<8;j++)i=i&1?0xedb88320^(i>>>1):i>>>1;return i>>>0});
function crc(data){let n=0xffffffff;for(const byte of data)n=crcTable[(n^byte)&255]^(n>>>8);return (n^0xffffffff)>>>0}
function header(n){const b=new Uint8Array(n),v=new DataView(b.buffer);return {b,u16:(i,x)=>v.setUint16(i,x,true),u32:(i,x)=>v.setUint32(i,x,true)}}
function zip(files){
 const chunks=[],directory=[];let offset=0,size=0;
 for(const [path,body] of Object.entries(files)){
  const name=enc.encode(path),data=enc.encode(decl+body),sum=crc(data),h=header(30),d=header(46);
  h.u32(0,0x04034b50);h.u16(4,20);h.u32(14,sum);h.u32(18,data.length);h.u32(22,data.length);h.u16(26,name.length);
  d.u32(0,0x02014b50);d.u16(4,20);d.u16(6,20);d.u32(16,sum);d.u32(20,data.length);d.u32(24,data.length);d.u16(28,name.length);d.u32(42,offset);
  chunks.push(h.b,name,data);directory.push(d.b,name);offset+=30+name.length+data.length;size+=46+name.length;
 }
 const end=header(22),count=Object.keys(files).length;
 end.u32(0,0x06054b50);end.u16(8,count);end.u16(10,count);end.u32(12,size);end.u32(16,offset);
 const output=new Uint8Array(offset+size+22);let at=0;
 for(const item of [...chunks,...directory,end.b]){output.set(item,at);at+=item.length}
 return output;
}
// A chart describes ranges, never executable code or external data.
function cleanChart(rows,chart){
 if(!chart||typeof chart!=='object')return null;
 const width=rows[0].length;
 const cat=chart.category,series=Array.isArray(chart.series)?[...new Set(chart.series)]:[];
 if(!Number.isInteger(cat)||cat<0||cat>=width||!series.length||series.length>4||series.some(i=>!Number.isInteger(i)||i<0||i>=width||i===cat)||rows.length<2)return null;
 let end=Number.isInteger(chart.endRow)?Math.max(2,Math.min(rows.length,chart.endRow)):rows.length;
 if(!chart.endRow&&rows.length>2&&rows.at(-1).some((v,i)=>!series.includes(i)&&/^\s*(?:total|totais|soma)\s*$/i.test(v)))end--;
 const type=['line','bar','pie'].includes(chart.type)?chart.type:'bar';
 return {type,category:cat,series:type==='pie'?series.slice(0,1):series,endRow:end,title:String(chart.title||rows[0][series[0]]||'Gráfico').slice(0,100)};
}
export function inferChart(rows,prompt=''){
 if(rows.length<2)return null;
 const numberish=v=>safeFormula(v)||/^-?(?:0|[1-9]\d*)(?:[.,]\d+)?$/.test(v);
 const isMeaningful=(v)=>v&&!/^\s*(?:total|totais|soma)\s*$/i.test(v);
 const category=rows[0].findIndex((v,i)=>/m[eê]s|data|dia|semana|aluno|nome|produto|categoria|item|descri[cç]|tarefa|ano/i.test(v)||rows.slice(1).some(r=>isMeaningful(r[i])&&!numberish(r[i]||'')));
 const series=rows[0].map((v,i)=>i).filter(i=>i!==category&&rows.slice(1).some(r=>numberish(r[i]||''))).slice(0,4);
 if(category<0||!series.length)return null;
 return cleanChart(rows,{type:/pizza|setor/i.test(prompt)?'pie':/linha|evolu[cç][aã]o/i.test(prompt)?'line':'bar',category,series,title:'Resumo dos dados'});
}
export function parseWorkbookResponse(text,prompt=''){
 let obj;
 try{obj=JSON.parse(text.trim().replace(/^\x60\x60\x60(?:json)?\s*/i,'').replace(/\s*\x60\x60\x60$/,''))}
 catch{throw Error('A IA não devolveu uma planilha válida.')}
 const rows=validate(Array.isArray(obj)?obj:obj?.rows);
 const title=typeof obj?.title==='string'?obj.title.trim().slice(0,80):'Planilha JARVIS';
 const wantsChart=/gr[aá]fic|chart|visualiza[cç][aã]o/i.test(prompt);
 const chart=/sem gr[aá]fic/i.test(prompt)?null:cleanChart(rows,obj?.chart)||(wantsChart?inferChart(rows,prompt):null);
 const invalid=rows.slice(1).flat().filter(v=>v.startsWith('=')&&!safeFormula(v)).length;
 return {rows,title:title||'Planilha JARVIS',chart,warning:invalid?'Algumas fórmulas não reconhecidas foram preservadas como texto.':''};
}
function chartParts(chart,rows,width){
 const c='http://schemas.openxmlformats.org/drawingml/2006/chart',a='http://schemas.openxmlformats.org/drawingml/2006/main',xdr='http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing';
 const ref=(col,first,last)=>'Planilha!$'+column(col)+'$'+first+(last?':$'+column(col)+'$'+last:'');
 // Formula references are generated only from validated numeric indices.
 const range=(col,first,last)=>ref(col,first,last);
 const series=chart.series.map((col,i)=>'<c:ser><c:idx val="'+i+'"/><c:order val="'+i+'"/><c:tx><c:strRef><c:f>'+range(col,1)+'</c:f><c:strCache><c:ptCount val="1"/><c:pt idx="0"><c:v>'+xml(rows[0][col])+'</c:v></c:pt></c:strCache></c:strRef></c:tx><c:cat><c:strRef><c:f>'+range(chart.category,2,chart.endRow)+'</c:f><c:strCache><c:ptCount val="'+(chart.endRow-1)+'"/>'+rows.slice(1,chart.endRow).map((r,i)=>'<c:pt idx="'+i+'"><c:v>'+xml(r[chart.category]||'')+'</c:v></c:pt>').join('')+'</c:strCache></c:strRef></c:cat><c:val><c:numRef><c:f>'+range(col,2,chart.endRow)+'</c:f></c:numRef></c:val></c:ser>').join('');
 const axis='<c:axId val="10"/><c:axId val="20"/>';
 const catAx='<c:catAx><c:axId val="10"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="b"/><c:tickLblPos val="nextTo"/><c:crossAx val="20"/><c:crosses val="autoZero"/><c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/></c:catAx>';
 const valAx='<c:valAx><c:axId val="20"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="l"/><c:majorGridlines/><c:tickLblPos val="nextTo"/><c:crossAx val="10"/><c:crosses val="autoZero"/><c:crossBetween val="between"/></c:valAx>';
 const plot=chart.type==='pie'?'<c:pieChart><c:varyColors val="1"/>'+series+'</c:pieChart>':chart.type==='line'?'<c:lineChart><c:grouping val="standard"/>'+series+axis+'</c:lineChart>'+catAx+valAx:'<c:barChart><c:barDir val="col"/><c:grouping val="clustered"/>'+series+'<c:gapWidth val="80"/>'+axis+'</c:barChart>'+catAx+valAx;
 const legend=chart.series.length>1||chart.type==='pie'?'<c:legend><c:legendPos val="b"/><c:overlay val="0"/></c:legend>':'';
 const marker=(tag,col,row)=>'<xdr:'+tag+'><xdr:col>'+col+'</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>'+row+'</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:'+tag+'>';
 return {
  'xl/worksheets/_rels/sheet1.xml.rels':'<Relationships xmlns="'+nsrel+'"><Relationship Id="rId1" Type="'+rel+'/drawing" Target="../drawings/drawing1.xml"/></Relationships>',
  'xl/drawings/_rels/drawing1.xml.rels':'<Relationships xmlns="'+nsrel+'"><Relationship Id="rId1" Type="'+rel+'/chart" Target="../charts/chart1.xml"/></Relationships>',
  'xl/drawings/drawing1.xml':'<xdr:wsDr xmlns:xdr="'+xdr+'" xmlns:a="'+a+'"><xdr:twoCellAnchor>'+marker('from',width+1,1)+marker('to',width+10,19)+'<xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="1" name="Gráfico 1"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="'+c+'"><c:chart xmlns:c="'+c+'" xmlns:r="'+rel+'" r:id="rId1"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor></xdr:wsDr>',
  'xl/charts/chart1.xml':'<c:chartSpace xmlns:c="'+c+'" xmlns:a="'+a+'"><c:chart><c:title><c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:r><a:t>'+xml(chart.title)+'</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title><c:plotArea><c:layout/>'+plot+'</c:plotArea>'+legend+'<c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart></c:chartSpace>'
 };
}
export function makeXlsx(data,options={}){
 const rows=validate(data),width=Math.max(...rows.map(r=>r.length)),range='A1:'+column(width-1)+rows.length;
 const chart=cleanChart(rows,options.chart),extra=chart?chartParts(chart,rows,width):{};
 const formats=rows[0].map(v=>/R\$|moeda|reais/i.test(v)?2:/%|percentual|porcentagem/i.test(v)?3:0);
 const cols=Array.from({length:width},(_,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+Math.min(48,Math.max(14,...rows.map(r=>Math.min(48,(r[i]||'').startsWith('=')?14:(r[i]||'').length+3))))+'" customWidth="1"/>').join('');
 const content=rows.map((r,i)=>'<row r="'+(i+1)+'">'+r.map((v,c)=>cell(v,c,i+1,formats[c])).join('')+'</row>').join('');
 return zip({
 ...extra,
 '[Content_Types].xml':'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+(chart?'<Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/><Override PartName="/xl/charts/chart1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/>':'')+'</Types>',
 '_rels/.rels':'<Relationships xmlns="'+nsrel+'"><Relationship Id="rId1" Type="'+rel+'/officeDocument" Target="xl/workbook.xml"/></Relationships>',
 'xl/workbook.xml':'<workbook xmlns="'+ns+'" xmlns:r="'+rel+'"><sheets><sheet name="Planilha" sheetId="1" r:id="rId1"/></sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>',
 'xl/_rels/workbook.xml.rels':'<Relationships xmlns="'+nsrel+'"><Relationship Id="rId1" Type="'+rel+'/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="'+rel+'/styles" Target="styles.xml"/></Relationships>',
 'xl/styles.xml':'<styleSheet xmlns="'+ns+'"><numFmts count="1"><numFmt numFmtId="164" formatCode="&quot;R$&quot; #,##0.00"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF125078"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="10" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>',
 'xl/worksheets/sheet1.xml':'<worksheet xmlns="'+ns+'" xmlns:r="'+rel+'"><dimension ref="'+range+'"/><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>'+cols+'</cols><sheetData>'+content+'</sheetData><autoFilter ref="'+range+'"/>'+(chart?'<drawing r:id="rId1"/>':'')+'</worksheet>'
 });
}
