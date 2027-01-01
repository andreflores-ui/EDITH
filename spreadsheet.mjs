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
function cell(raw,c,r){
 const address=column(c)+r,style=r===1?' s="1"':'';
 if(r>1&&safeFormula(raw))return '<c r="'+address+'"><f>'+xml(raw.slice(1))+'</f></c>';
 if(r>1&&/^-?(?:0|[1-9]\d*)(?:[.,]\d+)?$/.test(raw)&&Number.isFinite(Number(raw.replace(',','.'))))return '<c r="'+address+'"><v>'+Number(raw.replace(',','.'))+'</v></c>';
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
export function makeXlsx(data){
 const rows=validate(data),width=Math.max(...rows.map(r=>r.length)),range='A1:'+column(width-1)+rows.length;
 const cols=Array.from({length:width},(_,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+Math.min(48,Math.max(14,...rows.map(r=>Math.min(48,(r[i]||'').startsWith('=')?14:(r[i]||'').length+3))))+'" customWidth="1"/>').join('');
 const content=rows.map((r,i)=>'<row r="'+(i+1)+'">'+r.map((v,c)=>cell(v,c,i+1)).join('')+'</row>').join('');
 return zip({
 '[Content_Types].xml':'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>',
 '_rels/.rels':'<Relationships xmlns="'+nsrel+'"><Relationship Id="rId1" Type="'+rel+'/officeDocument" Target="xl/workbook.xml"/></Relationships>',
 'xl/workbook.xml':'<workbook xmlns="'+ns+'" xmlns:r="'+rel+'"><sheets><sheet name="Planilha" sheetId="1" r:id="rId1"/></sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>',
 'xl/_rels/workbook.xml.rels':'<Relationships xmlns="'+nsrel+'"><Relationship Id="rId1" Type="'+rel+'/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="'+rel+'/styles" Target="styles.xml"/></Relationships>',
 'xl/styles.xml':'<styleSheet xmlns="'+ns+'"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF125078"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>',
 'xl/worksheets/sheet1.xml':'<worksheet xmlns="'+ns+'"><dimension ref="'+range+'"/><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>'+cols+'</cols><sheetData>'+content+'</sheetData><autoFilter ref="'+range+'"/></worksheet>'
 });
}
