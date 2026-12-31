// No fetch handler and no cache: authenticated data stays out of persistent browser caches.
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('push',event=>{
 let msg={};try{msg=event.data?.json()||{};}catch{}
 // Only generic, fixed-title notifications. Destination is always the authenticated application.
 const body=typeof msg.body==='string'?msg.body.slice(0,200):'Une notification est disponible.';
 event.waitUntil(self.registration.showNotification('Second Brain OS',{body,icon:'/apple-touch-icon.png',...(msg.tag==='sb-test'?{}:{tag:'sb-update'}),data:{url:'/'}}));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 event.waitUntil((async()=>{
  for(const client of await self.clients.matchAll({type:'window',includeUncontrolled:true})){
   if(new URL(client.url).origin===self.location.origin&&new URL(client.url).pathname==='/'){await client.focus();return;}
  }
  await self.clients.openWindow('/');
 })());
});
