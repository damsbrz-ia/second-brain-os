import {PUSH_CRON,scheduledPush} from './push.mjs';
import {recordEvolution} from './memory-autonomy.mjs';
import {dailyDigest} from './intelligence.mjs';
import {collaboratorKey,collaboratorId} from './collaboration.mjs';
import {OAuthProvider, AuthorizationError, OAuthError, insufficientScope, authorizationErrorRedirect} from '@cloudflare/workers-oauth-provider';
import app, {safeEqual, validOwnerKey, oauthMcp, runScheduledWorkflows} from './worker.mjs';
import {CRON, maintain, githubWebhook} from './automations.mjs';

const PRODUCTION_ISSUER='https://second-brain-os.d-bidalliersou.workers.dev';
const CALLBACK='https://chatgpt.com/connector_platform_oauth_redirect';
const OWNER='owner';
const READ='brain:read', WRITE='brain:write', OFFLINE='offline_access';
const SCOPES=[READ,WRITE,OFFLINE];
const enc=new TextEncoder();
const json=(data,status=200,headers={})=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers}});
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
function noStore(headers=new Headers()){
 headers.set('Cache-Control','no-store');headers.set('Referrer-Policy','same-origin');headers.set('X-Content-Type-Options','nosniff');
 headers.set('Content-Security-Policy',"default-src 'none'; style-src 'self'; form-action 'self' https://chatgpt.com/connector_platform_oauth_redirect; frame-ancestors 'none'; base-uri 'none'");
 headers.set('X-Frame-Options','DENY');return headers;
}
const page=(content,status=200,headers=new Headers())=>{
 const h=noStore(headers);h.set('Content-Type','text/html; charset=utf-8');
 return new Response(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Autoriser Second Brain OS</title><link rel="stylesheet" href="/style.css"></head><body><main class="login"><div class="brand-mark">✳</div><h1>Second Brain OS</h1>${content}</main></body></html>`,{status,headers:h});
};
async function stamp(env){if(!validOwnerKey(env.OWNER_TOKEN,env))return null;return [...new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode('second-brain-os:oauth:v1:'+env.OWNER_TOKEN)))].map(n=>n.toString(16).padStart(2,'0')).join('');}
const bearer=req=>req.headers.get('Authorization')?.match(/^Bearer (.+)$/i)?.[1];
function ownToken(req,env){return safeEqual(bearer(req),env.OWNER_TOKEN);}
function sameStamp(a,b){return safeEqual(a,b);}
function consentHtml(details,handle){
 const mayWrite=details.scope.includes(WRITE);
 return `<p>Autorisation de connexion à ton second cerveau. Vérifie que tu viens bien d'ouvrir la connexion depuis ChatGPT.</p><div class="panel"><h2>${esc(details.clientName)}</h2><p>Le nom du client est déclaratif. Destination autorisée : <strong>${esc(details.redirectHost)}</strong>.</p><form method="post" action="/authorize" autocomplete="off"><input type="hidden" name="handle" value="${esc(handle)}"><input type="hidden" name="scope" value="${READ}"><p>Lecture : rechercher et consulter tes données.</p>${mayWrite?`<label class="check"><input type="checkbox" name="scope" value="${WRITE}"> Autoriser la création et la modification des données</label>`:''}<p>Une clé d’invité ne donne accès qu’à son espace partagé. Le propriétaire peut révoquer cet accès depuis Collaboration.</p><label for="owner-key">Clé d’accès Second Brain OS (propriétaire ou invité)</label><input id="owner-key" name="owner_key" type="password" maxlength="512" autocomplete="off"><div class="dialog-actions"><button class="secondary" name="decision" value="deny" formnovalidate>Refuser</button><button class="primary" name="decision" value="approve">Autoriser</button></div></form></div>`;
}
// Synchronizer token: an unguessable, one-use form secret delivered only in same-origin HTML.
// D1 atomically consumes it; the OAuth request is AES-GCM sealed using the form secret.
// No ambient browser authentication is used: owner must enter the key and explicitly consent.
const randHex=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>x.toString(16).padStart(2,'0')).join('');
const hex=bytes=>Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('');
const unhex=s=>Uint8Array.from(s.match(/../g)||[],x=>parseInt(x,16));
async function hashProof(proof){return hex(await crypto.subtle.digest('SHA-256',enc.encode('sb-consent:'+proof)));}
async function consentKey(proof){return crypto.subtle.importKey('raw',unhex(proof),{name:'AES-GCM'},false,['encrypt','decrypt']);}
async function beginFormConsent(env,request){
 const proof=randHex(32),iv=crypto.getRandomValues(new Uint8Array(12)),now=Math.floor(Date.now()/1000);
 const sealed=await crypto.subtle.encrypt({name:'AES-GCM',iv},await consentKey(proof),enc.encode(JSON.stringify(request)));
 await env.DB.prepare('DELETE FROM oauth_consent WHERE expires_at <= ?').bind(now).run();
 await env.DB.prepare('INSERT INTO oauth_consent(proof_hash,sealed_request,expires_at) VALUES(?,?,?)').bind(await hashProof(proof),hex(iv)+'.'+hex(sealed),now+300).run();
 return proof;
}
async function consumeFormConsent(env,proof){
 if(!/^[a-f0-9]{64}$/.test(proof))return null;
 const row=await env.DB.prepare('DELETE FROM oauth_consent WHERE proof_hash = ? AND expires_at > ? RETURNING sealed_request').bind(await hashProof(proof),Math.floor(Date.now()/1000)).first();
 if(!row)return null;
 try{const [iv,sealed]=row.sealed_request.split('.');return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:unhex(iv)},await consentKey(proof),unhex(sealed))));}catch{return null;}
}
async function authorize(req,env){
 const oauth=env.OAUTH_PROVIDER;
 try{
  if(req.method==='GET'){
   if(!await stamp(env))return page('<p>La clé propriétaire n’est pas encore configurée.</p>',503);
   const request=await oauth.parseAuthRequest(req);
   if(request.redirectUri!==CALLBACK||request.responseType!=='code'||request.codeChallengeMethod!=='S256'||!request.codeChallenge)return page('<p>Client ou protection PKCE non autorisés.</p>',400);
   const details=await oauth.describeConsent(request);
   if(details.redirectHost!=='chatgpt.com')return page('<p>Client non autorisé.</p>',400);
   // Establish a top-level, first-party user interaction before rendering the one-use consent form.
   // This is a relative same-origin navigation, not a redirect to user-controlled input.
   const url=new URL(req.url);
   if(url.searchParams.get('sb_continue')!=='1'){
    url.searchParams.set('sb_continue','1');
    return page(`<p>ChatGPT demande à accéder à ton second cerveau.</p><div class="panel"><p>Pour établir une session sécurisée dans Safari, continue directement sur ce site avant de saisir ta clé. Aucun cookie n’est nécessaire.</p><p><a class="primary" href="${esc(url.pathname+url.search)}">Continuer vers l’autorisation</a></p></div>`);
   }
   const proof=await beginFormConsent(env,request);
   return page(consentHtml(details,proof),200);
  }
  if(req.method==='POST'){
   const origin=req.headers.get('Origin'),site=req.headers.get('Sec-Fetch-Site');
   if(origin!==new URL(req.url).origin||(site&&site!=='same-origin'))return page('<p>Origine de formulaire non autorisée. Redémarre la connexion depuis ChatGPT.</p><p>Diagnostic : <strong>SB-OAUTH-ORIGIN</strong></p>',403);
   const ct=req.headers.get('Content-Type')||'';
   if(!ct.startsWith('application/x-www-form-urlencoded'))return page('<p>Formulaire invalide.</p>',415);
   const reader=req.body?.getReader();if(!reader)return page('<p>Formulaire absent.</p>',400);
   const decoder=new TextDecoder();let body='',size=0;
   for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>5000){await reader.cancel();return page('<p>Formulaire trop long.</p>',413);}body+=decoder.decode(value,{stream:true});}body+=decoder.decode();
   const form=new URLSearchParams(body),handle=form.get('handle')||'';
   if(!handle||handle.length>1024)return page('<p>Demande expirée ou invalide.</p>',400);
   const decision=form.get('decision');
   if(!['approve','deny'].includes(decision))return page('<p>Validation du formulaire manquante. Relance la connexion et appuie sur Autoriser.</p><p>Diagnostic : <strong>SB-OAUTH-DECISION</strong></p>',400);
   const key=form.get('owner_key');
   const isOwner=decision==='approve'&&validOwnerKey(key,env);
   const member=decision==='approve'&&!isOwner?await collaboratorKey(env,key):null;
   if(decision==='approve'&&!isOwner&&!member)return page('<p>Clé incorrecte ou accès révoqué. Vérifie ta propre clé et recommence la connexion depuis ChatGPT.</p><p>Diagnostic : <strong>SB-OAUTH-KEY</strong></p>',403);
   const request=await consumeFormConsent(env,handle);
   if(!request)return page('<p>Demande expirée, déjà utilisée ou invalide. Relance la connexion depuis ChatGPT.</p><p>Diagnostic : <strong>SB-OAUTH-TRANSACTION</strong></p>',400);
   if(request.redirectUri!==CALLBACK||request.responseType!=='code'||request.codeChallengeMethod!=='S256'||!request.codeChallenge)return page('<p>Client non autorisé.</p>',400);
   if(decision==='deny')return new Response(null,{status:302,headers:noStore(new Headers({Location:authorizationErrorRedirect(request,'access_denied')}))});
   const selected=[READ];if((isOwner||member?.role==='write')&&request.scope.includes(WRITE)&&form.getAll('scope').includes(WRITE))selected.push(WRITE);
   const userId=isOwner?OWNER:member.id;
   const props=isOwner?{ownerStamp:await stamp(env),userId}:{userId};
   const {redirectTo}=await oauth.completeAuthorization({request,userId,metadata:{client:'ChatGPT'},scope:selected,props,revokeExistingGrants:true});
   const headers=noStore();headers.set('Location',redirectTo);
   return new Response(null,{status:302,headers});
  }
  return page('<p>Méthode non autorisée.</p>',405);
 }catch(e){
  if(e instanceof AuthorizationError){
   // Redirect only to a URL validated by the library, and independently allowlisted.
   if(e.redirectTo){const url=new URL(e.redirectTo);if(url.origin+url.pathname===CALLBACK)return new Response(null,{status:302,headers:noStore(new Headers({Location:url.href}))});}
   // Use fixed, non-sensitive messages only. Never display query parameters, cookie values or secrets.
   const diagnostics=new Map([
    ['This authorization was not started in this browser; start again',['SB-OAUTH-COOKIE','Le cookie de session n’a pas été reçu. Relance la connexion dans le même onglet Safari, avec les cookies autorisés.']],
    ['This authorization expired or was already used; start again',['SB-OAUTH-TRANSACTION','La demande de consentement est expirée, déjà utilisée ou indisponible. Relance la connexion depuis ChatGPT.']],
    ['This authorization belongs to a different browser session; start again',['SB-OAUTH-SESSION','La demande appartient à une autre session de navigateur. Relance la connexion dans le même onglet.']],
    ['Invalid client_id',['SB-OAUTH-CLIENT','Le client OAuth n’est pas reconnu. Relance la connexion depuis ChatGPT.']],
    ['Invalid redirect URI',['SB-OAUTH-CALLBACK','L’adresse de retour OAuth n’est pas autorisée.']]
   ]);
   const [code,message]=diagnostics.get(e.description)||['SB-OAUTH-REQUEST','La demande OAuth n’a pas passé les contrôles de validation. Redémarre la connexion depuis ChatGPT.'];
   return page(`<p>${esc(message)}</p><p>Diagnostic : <strong>${code}</strong></p>`,400);
  }
  return page('<p>Impossible de réaliser l’autorisation. Réessaie plus tard.</p>',500);
 }
}
function createProvider(issuer){
 const resource=issuer+'/mcp';
 return new OAuthProvider({
  apiRoute:'/mcp',authorizeEndpoint:'/authorize',tokenEndpoint:'/oauth/token',clientRegistrationEndpoint:'/oauth/register',
  scopesSupported:SCOPES,requiredScopes:[READ,WRITE],
  resourceMetadata:{resource,authorization_servers:[issuer],resource_name:'Second Brain OS',bearer_methods_supported:['header']},
  accessTokenTTL:900,refreshTokenTTL:2592000,refreshTokenIdleTTL:2592000,clientRegistrationTTL:7776000,
  clientIdMetadataDocumentEnabled:false,
  clientRegistrationCallback:({clientMetadata})=>{
   const redirects=clientMetadata.redirect_uris;
   if(!Array.isArray(redirects)||redirects.length!==1||redirects[0]!==CALLBACK)return {code:'invalid_redirect_uri',description:'Seul le rappel OAuth officiel ChatGPT est autorisé.'};
  },
  tokenExchangeCallback:async({env,props,userId,resource:aud})=>{
   const allowed=userId===OWNER?sameStamp(props?.ownerStamp,await stamp(env)):!!(await collaboratorId(env,userId));
   if(aud!==resource||props?.userId!==userId||!allowed)throw new OAuthError('invalid_grant',{description:'Autorisation expirée ou révoquée.'});
  },
  apiHandler:{async fetch(req,env,ctx){
   const identity=ctx.props?.userId;
   const member=identity&&identity!==OWNER?await collaboratorId(env,identity):null;
   const allowed=identity===OWNER?sameStamp(ctx.props?.ownerStamp,await stamp(env)):!!member;
   if(ctx.auth?.audience!==resource||!allowed)return json({error:'invalid_token'},401,{'WWW-Authenticate':`Bearer error="invalid_token", resource_metadata="${issuer}/.well-known/oauth-protected-resource/mcp"`});
   if(!ctx.auth.scope.includes(READ))return insufficientScope(ctx.auth,[READ]);
   return oauthMcp(req,env,ctx.auth.scope.includes(WRITE)&&(!member||member.role==='write')?'write':'read',member);
  }},
  defaultHandler:{async fetch(req,env){
    const u=new URL(req.url);
    if(u.pathname==='/authorize')return authorize(req,env);
    return app.fetch(req,env);
  }}
 });
}
const providers=new Map();
export default {
 async scheduled(controller,env){if(controller.cron===PUSH_CRON){await scheduledPush(env,controller.scheduledTime);return;}if(controller.cron===CRON){await maintain(env,controller.scheduledTime);await dailyDigest(env,controller.scheduledTime);await recordEvolution(env,controller.scheduledTime);await runScheduledWorkflows(env,controller.scheduledTime);}},
 async fetch(req,env,ctx){
  const u=new URL(req.url),p=u.pathname,issuer=env.MCP_ISSUER||PRODUCTION_ISSUER;
  if(p==='/webhooks/github'){try{return await githubWebhook(req,env);}catch{return json({error:'Webhook temporairement indisponible'},500);}}
  const oauth=p==='/mcp'||p==='/authorize'||p.startsWith('/oauth/')||p.startsWith('/.well-known/oauth-');
  if(!oauth)return app.fetch(req,env);
  if(u.origin!==issuer)return json({error:'Origine OAuth non autorisée'},421);
  const origin=req.headers.get('Origin');
  if(p==='/mcp'&&origin!==null&&origin!==issuer&&origin!==new URL(CALLBACK).origin)return json({error:'Origine MCP non autorisée'},403);
  // Preserve the existing explicitly issued REST/MCP credentials. No unknown token can take this path.
  if(p==='/mcp'&&(ownToken(req,env)||safeEqual(bearer(req),env.WRITE_TOKEN)||safeEqual(bearer(req),env.READ_TOKEN)))return app.fetch(req,env);
  if(!env.OAUTH_KV)return json({error:'OAuth non configuré'},503);
  let provider=providers.get(issuer);if(!provider){provider=createProvider(issuer);providers.set(issuer,provider);}
  try{return await provider.fetch(req,env,ctx);}catch(e){return json({error:'OAuth temporairement indisponible'},500);}
 }
};
