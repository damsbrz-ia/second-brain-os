import {DatabaseSync} from 'node:sqlite';
import {readFileSync,openSync,closeSync,unlinkSync,statSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {decryptBackup,verifyBackup,TABLES,MAX_BACKUP} from '../public/backup.mjs';
// No remote API, no destructive SQL against an existing file.
export async function restoreIsolated(payload,output){
 await verifyBackup(payload);
 const fd=openSync(output,'wx',0o600);closeSync(fd);
 let db;
 try{
  db=new DatabaseSync(output);
  for(const name of ['0001_init.sql','0002_oauth_consent.sql','0003_automations.sql','0004_documents.sql','0005_backup.sql','0013_document_analysis.sql'])db.exec(readFileSync(new URL('../migrations/'+name,import.meta.url),'utf8'));
  const triggers=db.prepare("SELECT name,sql FROM sqlite_master WHERE type='trigger'").all();
  const quote=s=>'"'+s.replaceAll('"','""')+'"';
  db.exec('BEGIN; PRAGMA defer_foreign_keys=ON;');
  for(const t of triggers)db.exec('DROP TRIGGER '+quote(t.name));
  for(const t of [...TABLES].reverse())db.exec('DELETE FROM '+t);
  db.exec('DELETE FROM memory_index;');
  for(const t of TABLES){
   const columns=db.prepare('PRAGMA table_info('+t+')').all().map(c=>c.name);
   const insert=db.prepare('INSERT INTO '+t+'('+columns.map(quote).join(',')+') VALUES('+columns.map(()=>'?').join(',')+')');
   for(const original of payload.tables[t]){
    const row=t==='document_files'&&!Object.hasOwn(original,'analysis_revision')&&!Object.hasOwn(original,'analysis_json')?{...original,analysis_revision:0,analysis_json:'{}'}:original;
    if(Object.keys(row).length!==columns.length||columns.some(c=>!Object.hasOwn(row,c)||!['string','number'].includes(typeof row[c])&&row[c]!==null))throw Error('Colonnes incompatibles : '+t);
    insert.run(...columns.map(c=>row[c]));
   }
  }
  db.exec("INSERT INTO memory_index(rowid,title,tags,content,metadata,extracted) SELECT n.rowid,n.title,n.tags,n.content,n.metadata,coalesce(f.extracted_text,'') FROM nodes n LEFT JOIN document_files f ON f.node_id=n.id WHERE n.deleted_at IS NULL;");
  for(const t of triggers)db.exec(t.sql);
  if(db.prepare('PRAGMA foreign_key_check').all().length)throw Error('Références invalides');
  if(db.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error('Intégrité SQLite invalide');
  for(const t of TABLES)if(db.prepare('SELECT count(*) AS n FROM '+t).get().n!==payload.manifest.counts[t])throw Error('Nombre de lignes différent');
  db.exec('COMMIT;');db.close();db=null;
  return {counts:payload.manifest.counts,output};
 }catch(e){if(db){try{db.close()}catch{}}unlinkSync(output);throw e;}
}
async function secret(){
 // Password is read without echo on an interactive terminal; never in argv or saved.
 if(!process.stdin.isTTY)throw Error('Terminal interactif requis pour la phrase secrète.');
 process.stderr.write('Phrase secrète de sauvegarde : ');
 process.stdin.setRawMode(true);process.stdin.resume();process.stdin.setEncoding('utf8');
 return new Promise((resolve,reject)=>{let value='';const done=()=>{process.stdin.off('data',onData);process.stdin.setRawMode(false);process.stdin.pause();process.stderr.write('\n');};function onData(chunk){for(const c of chunk){if(c==='\u0003'){done();reject(Error('Annulé'));return;}if(c==='\r'||c==='\n'){done();resolve(value);return;}if(c==='\u007f'||c==='\b')value=value.slice(0,-1);else if(c>=' '&&value.length<1024)value+=c;}}process.stdin.on('data',onData);});
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 try{const [input,output]=process.argv.slice(2);if(!input||!output)throw Error('Usage : node scripts/restore-backup.mjs fichier.sbbackup nouvelle-base.sqlite');if(statSync(input).size>MAX_BACKUP+50)throw Error('Fichier trop volumineux');const payload=await decryptBackup(readFileSync(input),await secret());const result=await restoreIsolated(payload,output);console.log('Restauration locale isolée réussie :',JSON.stringify(result));}catch(e){console.error('Restauration refusée : '+e.message);process.exitCode=1;}
}
