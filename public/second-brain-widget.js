// Second Brain OS V1.2.1 — Scriptable on iPhone, no external libraries.
// Paste this into your own Scriptable script. Never paste the credential into the source.
const BASE="https://second-brain-os.d-bidalliersou.workers.dev";
const STORE="second-brain-widget-v1";
const C={project:"#ba8aff",knowledge:"#52edf2",skill:"#ffa661",document:"#87b3ff",report:"#eb94e6",task:"#9eebb8",note:"#ebebeb",appointment:"#ffcc70",decision:"#cca8ff",goal:"#b3ffa6"};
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
// Adaptation of the LARP Studio spiral: only the authenticated snapshot supplies stars.
function seed(p){
 let h=2166136261;
 for(const ch of [p.x,p.y,p.type,p.importance].join("|"))h=Math.imul(h^ch.charCodeAt(0),16777619);
 return h>>>0;
}
function position(p,width,height){
 let state=seed(p);
 const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
 const tau=2*Math.PI,u=random(),arm=Math.floor(random()*4);
 const phi=random()*tau,g=Math.sqrt(-2*Math.log(Math.max(.000001,random())))*Math.cos(phi);
 const h=Math.sqrt(-2*Math.log(Math.max(.000001,random())))*Math.sin(phi);
 const r=2.2*Math.pow(u,1.4),t=arm*tau/4+r*2.7+.23*g/(.65+r);
 let x=r*Math.cos(t)+.10*g,y=.15*h*(1-r/3),z=r*Math.sin(t)+.10*h;
 if(random()<1/12){x=.42*g;y=.32*h;z=.4*Math.cos(phi);}
 const co=Math.cos(.36),si=Math.sin(.36),cp=Math.cos(.62),sp=Math.sin(.62);
 const X=co*x+si*z,Z=-si*x+co*z,Y=cp*y-sp*Z,Z2=sp*y+cp*Z;
 const scale=3/Math.max(1.7,5.1-Z2);
 const clamp=(n,limit)=>Math.max(-limit,Math.min(limit,n));
 return new Point(width*.5+clamp(X*scale/1.7,.94)*width*.46,height*.53+clamp(Y*scale/1.25,.94)*height*.40);
}
function galaxyBackground(snapshot,width,height){
 const ctx=new DrawContext();ctx.size=new Size(width,height);ctx.opaque=true;ctx.respectScreenScale=true;
 ctx.setFillColor(new Color("#03050d"));ctx.fillRect(new Rect(0,0,width,height));
 const points=snapshot.galaxy.points||[],links=snapshot.galaxy.links||[];
 const positions=points.map(p=>position(p,width,height));
 for(const edge of links){const a=positions[edge[0]],b=positions[edge[1]];if(!a||!b)continue;const path=new Path();path.move(a);path.addLine(b);ctx.addPath(path);ctx.setStrokeColor(new Color("#93a6ec",.23));ctx.setLineWidth(.48);ctx.strokePath();}
 // Each halo is centered on its one real node; never generate background stars.
 for(let i=0;i<points.length;i++){
  const p=points[i],at=positions[i],color=C[p.type]||"#a8b2c9";
  const r=(.65+Math.min(5,Math.max(1,p.importance||1))*.25)*(p.type==="project"?1.25:1);
  for(const [factor,alpha] of [[5,.035],[3,.08],[1.8,.24],[1,.96]]){
   const radius=r*factor;ctx.setFillColor(new Color(color,alpha));ctx.fillEllipse(new Rect(at.x-radius,at.y-radius,radius*2,radius*2));
  }
 }
 return ctx.getImage();
}
function metric(parent,value,label,link,color){
 const s=parent.addStack();s.layoutVertically();s.url=url(link);s.setPadding(4,6,4,6);s.backgroundColor=new Color("#0b1020",.83);s.cornerRadius=9;
 text(s,value==null?"—":value,small?17:20,color,true);text(s,label,9,"#dbe1f4");return s;
}
function draw(data){
 const c=data.counts,g=data.galaxy;
 const galaxyOnly=mode==="galaxie"||mode==="galaxy";
 widget.url=url(galaxyOnly?"galaxy":"home");
 widget.backgroundImage=galaxyBackground(data,small?158:338,large?354:158);
 const header=widget.addStack();header.centerAlignContent();text(header,"SECOND BRAIN",10,"#d2c2ff",true);header.addSpacer();
 if(!small)text(header,galaxyOnly?"GALAXIE":"DASHBOARD",9,"#c0c9df",true);
 widget.addSpacer(3);
 const headline=widget.addStack();headline.centerAlignContent();text(headline,c.total+" fiches",small?19:24,"#ffffff",true);headline.addSpacer();
 if(g.partial)text(headline,g.points.length+"/"+c.total,9,"#d6dafa");
 if(!g.points.length)text(widget,"Aucune fiche",11,"#dbe1f4");
 widget.addSpacer();
 const a=widget.addStack();a.spacing=4;
 metric(a,c.projects,"Projets","projects",C.project);
 metric(a,c.open_tasks,"Tâches","tasks",C.task);
 if(!small){metric(a,c.knowledge,"Savoir","knowledge",C.knowledge);metric(a,c.documents,"Docs","documents",C.document);}
 if(large&&!galaxyOnly){
  widget.addSpacer(4);const b=widget.addStack();b.spacing=4;
  metric(b,c.skills,"Skills","skills",C.skill);metric(b,c.reports,"Rapports","reports",C.report);
 }
 widget.addSpacer(4);
 const footer=widget.addStack();footer.centerAlignContent();
 const f=new DateFormatter();f.dateFormat="HH:mm";f.locale="fr_FR";
 text(footer,"Maj "+f.string(new Date(data.updated_at)),9,"#d0d5e6");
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
