// Second Brain OS V1.2 — Scriptable on iPhone, no external libraries.
// Paste this into your own Scriptable script. Never paste the credential into the source.
const BASE="https://second-brain-os.d-bidalliersou.workers.dev";
const STORE="second-brain-widget-v1";
const C={project:"#b9a2ff",knowledge:"#66e5e9",skill:"#f1da80",appointment:"#87d7a5",document:"#faad71",goal:"#f9a1d2",task:"#a6bfed",decision:"#f9be8c",report:"#c9a7f1",note:"#a8b2c9"};
const mode=String(args.widgetParameter||"dashboard").trim().toLowerCase();
const family=config.widgetFamily||"medium";
const small=family==="small",large=family==="large"||family==="extraLarge";
const widget=new ListWidget();
widget.backgroundColor=new Color("#10131e");
widget.setPadding(12,13,12,13);
widget.refreshAfterDate=new Date(Date.now()+20*60*1000);
const url=view=>BASE+"/?view="+view;
const text=(stack,value,size,color="#f3f5ff",bold=false)=>{
 const t=stack.addText(String(value));t.font=bold?Font.boldSystemFont(size):Font.systemFont(size);t.textColor=new Color(color);t.lineLimit=1;t.minimumScaleFactor=.65;return t;
};
const errorWidget=(message)=>{
 text(widget,"SECOND BRAIN",11,"#b6aaff",true);
 widget.addSpacer(8);text(widget,"Widget indisponible",15,"#f3f5ff",true);
 widget.addSpacer(5);text(widget,message,11,"#bdc5d6");
 widget.url=url("home");
};
function figure(snapshot,width,height){
 const ctx=new DrawContext();ctx.size=new Size(width,height);ctx.opaque=false;ctx.respectScreenScale=true;
 const points=snapshot.galaxy.points||[],links=snapshot.galaxy.links||[];
 const pos=p=>new Point(5+p.x/1000*(width-10),5+p.y/1000*(height-10));
 for(const edge of links){const a=points[edge[0]],b=points[edge[1]];if(!a||!b)continue;const path=new Path();path.move(pos(a));path.addLine(pos(b));ctx.addPath(path);ctx.setStrokeColor(new Color("#8391ce",.22));ctx.setLineWidth(.55);ctx.strokePath();}
 for(const p of points){const at=pos(p),r=1.1+Math.min(5,Math.max(1,p.importance||1))*.27;ctx.setFillColor(new Color(C[p.type]||"#a8b2c9",.22));ctx.fillEllipse(new Rect(at.x-r*2,at.y-r*2,r*4,r*4));ctx.setFillColor(new Color(C[p.type]||"#a8b2c9"));ctx.fillEllipse(new Rect(at.x-r,at.y-r,r*2,r*2));}
 return ctx.getImage();
}
function metric(parent,value,label,link,color){
 const s=parent.addStack();s.layoutVertically();s.url=url(link);s.setPadding(6,7,6,7);s.backgroundColor=new Color("#202435");s.cornerRadius=9;
 text(s,value,20,color,true);text(s,label,10,"#bfc6dc");return s;
}
function draw(data){
 const c=data.counts,g=data.galaxy;
 widget.url=url(mode==="galaxie"||mode==="galaxy"?"galaxy":"home");
 const header=widget.addStack();header.centerAlignContent();text(header,"SECOND BRAIN",10,"#b9a7ff",true);header.addSpacer();
 if(!small)text(header,"OS",10,"#8a96b6");
 widget.addSpacer(6);
 const galaxyOnly=mode==="galaxie"||mode==="galaxy";
 if(!galaxyOnly){
  text(widget,c.total+" fiches",small?20:22,"#f3f5ff",true);
  widget.addSpacer(5);
  const a=widget.addStack();a.spacing=6;
  metric(a,c.projects,"Projets","projects",C.project);metric(a,c.open_tasks,"Tâches","tasks",C.task);
  if(!small){metric(a,c.knowledge,"Savoir","knowledge",C.knowledge);metric(a,c.documents,"Docs","documents",C.document);}
 }
 if(galaxyOnly||large){
  if(!galaxyOnly)widget.addSpacer(8);
  const scene=widget.addStack();scene.layoutVertically();scene.url=url("galaxy");scene.centerAlignContent();
  if(!small)text(scene,"GALAXIE • "+g.points.length+" / "+c.total,10,"#b9a7ff",true);
  if(!g.points.length)text(scene,"Aucune fiche",12,"#bdc5d6");
  else{const im=scene.addImage(figure(data,small?112:264,small?73:large?142:74));im.imageSize=new Size(small?112:264,small?73:large?142:74);}
  if(!small&&g.partial)text(scene,"Vue partielle",9,"#bdc5d6");
 }
 widget.addSpacer();
 const footer=widget.addStack();footer.centerAlignContent();
 const f=new DateFormatter();f.dateFormat="HH:mm";f.locale="fr_FR";
 text(footer,"Maj "+f.string(new Date(data.updated_at)),9,"#a4acc4");
 if(!small){footer.addSpacer();const link=text(footer,galaxyOnly?"Dashboard ›":"Galaxie ›",10,"#77dce8",true);link.url=url(galaxyOnly?"home":"galaxy");}
}
async function run(){
 if(!config.runsInWidget){
  const menu=new Alert();menu.title="Second Brain OS";menu.message="Clé dédiée, limitée aux statistiques et à la carte anonyme.";
  menu.addAction("Aperçu");menu.addAction("Configurer / renouveler la clé");menu.addAction("Oublier la clé");menu.addCancelAction("Annuler");
  const selection=await menu.presentSheet();
  if(selection===-1)return;
  if(selection===2){if(Keychain.contains(STORE))Keychain.remove(STORE);return;}
  if(selection===1||!Keychain.contains(STORE)){
   const a=new Alert();a.title="Clé du widget";a.message="Générée dans Second Brain OS → Paramètres → Widgets iPhone. Ne saisis pas la clé propriétaire.";a.addSecureTextField("sbwg_…");a.addAction("Enregistrer");a.addCancelAction("Annuler");if(await a.presentAlert()!==0)return;
   const candidate=a.textFieldValue(0).trim();if(!/^sbwg_[0-9a-f]{64}$/.test(candidate)){errorWidget("Clé widget invalide");await widget.presentMedium();return;}
   Keychain.set(STORE,candidate);
  }
 }
 if(!Keychain.contains(STORE))errorWidget("Configure la clé dans Scriptable.");
 else{
  try{
   const req=new Request(BASE+"/api/widget/snapshot");req.method="GET";req.headers={Authorization:"Bearer "+Keychain.get(STORE)};req.timeoutInterval=10;req.onRedirect=()=>null;
   const data=await req.loadJSON();
   if(req.response.statusCode!==200||!data.counts||!Array.isArray(data.galaxy?.points))throw Error("Invalid snapshot");
   draw(data);
  }catch{errorWidget("Connexion ou clé à vérifier.");}
 }
 if(config.runsInWidget)Script.setWidget(widget);
 else await widget.presentMedium();
}
await run();
Script.complete();
