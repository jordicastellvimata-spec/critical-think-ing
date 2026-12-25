import fs from 'node:fs';
import path from 'node:path';
import { parse, serialize } from 'parse5';
import { catalog, exactOriginals, attributePrefixes } from '../src/i18n/catalog.mjs';
import { seoPages } from './seo.mjs';
import { articlePages, articleText } from '../src/data/articlePages.mjs';

const dist = path.resolve('dist');
const origin = 'https://critical-think.ing';
const locales = ['ca','es','en','fr'];
// La versió catalana manté els vídeos originals; les altres llengües fan servir
// les versions en castellà facilitades per Jordi. Consuelo Díez no canvia.
const spanishVideoIds = new Map([
  ['MsNUgPVIzno', 'jfToCZLVHyI'], // Pilar Benejam
  ['HF1hAjiPPBs', 'zH4SParIxRY'], // Finalitats
  ['LU0PjSDxIK4', 'YG2ZMIE22Ac'], // Antoni Santisteban
]);
const localeNames = {ca:'Català',es:'Español',en:'English',fr:'Français'};
const localeCodes = {ca:'CA',es:'ES',en:'EN',fr:'FR'};
const publicPrefixes = ['/images/','/documents/','/_astro/','/favicon','/assets/'];
const pages = [];
function discover(base, relative = '') {
  for (const entry of fs.readdirSync(base, {withFileTypes:true})) {
    const next = path.join(base,entry.name), rel = path.posix.join(relative,entry.name);
    if (entry.isDirectory()) discover(next,rel);
    else if (entry.name.endsWith('.html') && !/^((es|en|fr)\/)/.test(rel)) pages.push(rel);
  }
}
discover(dist);
if (!pages.length) throw Error('No s’han generat pàgines HTML amb Astro.');
const source = new Map(pages.map(p=>[p,fs.readFileSync(path.join(dist,p),'utf8')]));
const untranslated = {es:new Set(),en:new Set(),fr:new Set()};
const norm = s => String(s).replace(/\s+/g,' ').trim();
const known = new Map();
for(const item of catalog) {
  if(item.length!==4 || !item[0] || !item[1] || !item[2] || !item[3]) throw Error('Entrada de traducció incompleta: '+JSON.stringify(item));
  if(known.has(norm(item[0]))) throw Error('Text català duplicat: '+item[0]);
  known.set(norm(item[0]),{es:item[1],en:item[2],fr:item[3]});
}
const originals = new Set(exactOriginals.map(norm));
function translate(value,locale,record=true) {
  const text=norm(value);
  if(!text || locale==='ca' || /^[\d\s/.,·–—()\-©↗↓:]+$/.test(text) || originals.has(text)) return value;
  const x=known.get(text);
  if(x) return String(value).match(/^\s*/)[0]+x[locale]+String(value).match(/\s*$/)[0];
  // Keep bibliographic titles/registered names as originally published.
  if(/^(https?:|mailto:|ISBN|PID20\d\d|EDU20\d\d|GREDICS|ORCID|UAB|MICIU|AEI)/.test(text))return value;
  // Accessible controls often attach a translated verb to the unchanged title of a work.
  for(const [prefix,translations] of attributePrefixes){
    if(text.startsWith(prefix)){
      const suffix=text.slice(prefix.length);
      const translated=translations[locales.indexOf(locale)-1]+(known.get(norm(suffix))?.[locale] ?? suffix);
      return String(value).match(/^\s*/)[0]+translated+String(value).match(/\s*$/)[0];
    }
  }
  if(record && text.length>2 && /[a-zà-ü]/i.test(text))untranslated[locale].add(text);
  return value;
}
function attr(el,name){return el.attrs?.find(a=>a.name===name)?.value}
function setAttr(el,name,value){
  if(!el.attrs)el.attrs=[];
  const a=el.attrs.find(x=>x.name===name);
  if(a)a.value=value;else el.attrs.push({name,value});
}
function removeAttr(el,name){if(el.attrs)el.attrs=el.attrs.filter(x=>x.name!==name)}
function walk(el,fn){fn(el);for(const x of el.childNodes||[])walk(x,fn);if(el.content)walk(el.content,fn)}
function find(root,name){let value;walk(root,e=>{if(!value && e.tagName===name)value=e});return value}
function addChild(parent,item){
 parent.childNodes||=[];parent.childNodes.push(item);item.parentNode=parent;
}
function element(tag,attributes){
 return {nodeName:tag,tagName:tag,attrs:Object.entries(attributes).map(([name,value])=>({name,value})),namespaceURI:'http://www.w3.org/1999/xhtml',childNodes:[]};
}
function currentRoute(p){return p.replace(/index\.html$/,'').replace(/^\.\//,'')}
function setHeadMeta(head,name,value,key='name'){
 const existing=(head.childNodes||[]).find(node=>node.tagName==='meta' && attr(node,key)===name);
 if(existing)setAttr(existing,'content',value);
 else addChild(head,element('meta',{[key]:name,content:value}));
}
function localizedRoute(route,locale){return '/' + (locale==='ca'?'':locale+'/') + route}
function publicAsset(url){return publicPrefixes.some(p=>url.startsWith(p))}
function translatedHref(href,locale) {
 if (!href || href.startsWith('#') || /^([a-z]+:)?\/\//i.test(href) || href.startsWith('mailto:') || href.startsWith('tel:'))return href;
 if (!href.startsWith('/'))return href; // Existing relative URLs are not reinterpreted.
 if(publicAsset(href))return href;
 const [beforeHash,...hashParts]=href.split('#');
 const [pathname,search='']=beforeHash.split('?');
 if(pathname==='/' || pathname==='' || !/\.[a-z0-9]+$/i.test(pathname)){
   const dest=pathname.startsWith('/')?pathname.slice(1):pathname;
   return localizedRoute(dest,locale)+(search?'?'+search:'')+(hashParts.length?'#'+hashParts.join('#'):'');
 }
 return href;
}
const allDocuments = new Map();
for(const [file,html] of source){
 const route=currentRoute(file);
 const article=Object.values(articlePages).find(a=>route==='publicacions/'+a.slug+'/');
 for(const locale of locales){
   const doc=parse(html);
   const htmlNode=find(doc,'html');setAttr(htmlNode,'lang',locale);
   const head=find(doc,'head');
   const canonical=origin+localizedRoute(route,locale);
   addChild(head,element('link',{rel:'canonical',href:canonical}));
   for(const alt of locales){
     addChild(head,element('link',{rel:'alternate',hreflang:alt,href:origin+localizedRoute(route,alt)}));
   }
   addChild(head,element('link',{rel:'alternate',hreflang:'x-default',href:origin+localizedRoute(route,'ca')}));
   const metaDesc=find(doc,'meta'); // All metadata handled by traversal below.
   walk(doc,el=>{
     if(el.nodeName==='#text'){
       if(['script','style','textarea'].includes(el.parentNode?.tagName))return;
       if(article && (attr(el.parentNode,'data-article-field')!==undefined || attr(el.parentNode,'data-article-keyword')!==undefined || attr(el.parentNode,'lang')===article.originalLang))return;
       if(el.parentNode?.tagName==='title' && String(el.value).includes(' | critical-think.ing')){
         const [title]=String(el.value).split(' | critical-think.ing');
         el.value=translate(title,locale)+' | critical-think.ing';return;
       }
       el.value=translate(el.value,locale);return;
     }
     if(!el.attrs)return;
     if(el.tagName==='a' && attr(el,'data-lang-link')){
       const target=attr(el,'data-lang-link');
       setAttr(el,'href',localizedRoute(route,target)); 
       if(target===locale)setAttr(el,'aria-current','page');else removeAttr(el,'aria-current');
     }else if(el.tagName==='a' && attr(el,'href')){
       setAttr(el,'href',translatedHref(attr(el,'href'),locale));
     }
     if(attr(el,'data-lang-current')!==undefined)setAttr(el,'data-lang-current',localeCodes[locale]);
     if(el.tagName==='span' && attr(el,'class')?.includes('lang-current-text')){
       if(el.childNodes?.[0]?.nodeName==='#text')el.childNodes[0].value=localeCodes[locale];
     }
     for(const attribute of ['alt','aria-label','title','placeholder','data-video-title']){
       const v=attr(el,attribute);
       if(v)setAttr(el,attribute,translate(v,locale,false));
     }
     if(el.tagName==='meta'&&['description','og:description','og:title'].includes(attr(el,'name')||attr(el,'property'))){
       const v=attr(el,'content');
       if(v){ 
        if(v.includes(' | critical-think.ing')){
          const t=v.split(' | critical-think.ing')[0];
          setAttr(el,'content',translate(t,locale)+' | critical-think.ing');
        }else setAttr(el,'content',translate(v,locale));
       }
     }
   });
   if(article){
     const localized=articleText(article,locale);
     walk(doc,el=>{
       if(!el.attrs)return;
       const field=attr(el,'data-article-field');
       const keyword=attr(el,'data-article-keyword');
       if(field!==undefined || keyword!==undefined){
         const value=field!==undefined?localized[field]:localized.keywords[Number(keyword)];
         if(typeof value!=='string')throw Error('Missing publication translation: '+article.doi+' '+locale+' '+(field??keyword));
         el.childNodes=[{nodeName:'#text',value,parentNode:el}];
       }
       if(attr(el,'data-article-original')!==undefined){
         if(localized.originalAbstract)removeAttr(el,'hidden');else setAttr(el,'hidden','');
       }
     });
   }
   // Replace video players, thumbnails and YouTube links only outside Catalan.
   if(locale!=='ca') {
     walk(doc,el=>{
       if(!el.attrs)return;
       for(const attribute of ['data-video-id','src','href']) {
         const value=attr(el,attribute);
         if(!value)continue;
         let localized=value;
         for(const [caId,esId] of spanishVideoIds)localized=localized.replaceAll(caId,esId);
         if(localized!==value)setAttr(el,attribute,localized);
       }
     });
   }
   // Localized editorial metadata and social preview URLs.
   const seo=seoPages[route]?.[locale];
   if(seo){
     const titleNode=find(head,'title');
     if(titleNode)titleNode.childNodes=[{nodeName:'#text',value:seo.title,parentNode:titleNode}];
     setHeadMeta(head,'description',seo.description);
     setHeadMeta(head,'og:title',seo.title,'property');
     setHeadMeta(head,'og:description',seo.description,'property');
     setHeadMeta(head,'twitter:title',seo.title);
     setHeadMeta(head,'twitter:description',seo.description);
   }
   setHeadMeta(head,'og:url',canonical,'property');
   setHeadMeta(head,'og:locale',{ca:'ca_ES',es:'es_ES',en:'en_GB',fr:'fr_FR'}[locale],'property');
   const dest=path.join(dist,(locale==='ca'?'':locale),file);
   fs.mkdirSync(path.dirname(dest),{recursive:true});
   fs.writeFileSync(dest,serialize(doc));
   allDocuments.set(localizedRoute(route,locale),doc);
 }
}
// A language change preserves the current section's hash; anchor IDs are the same in all languages.
const xmlEscape = value => String(value).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
const sitemapUrls=pages.flatMap(file=>{
 const route=currentRoute(file);
 return locales.map(locale=>{
   const loc=origin+localizedRoute(route,locale);
   const alternates=locales.map(alt=>
     '    <xhtml:link rel="alternate" hreflang="'+alt+'" href="'+xmlEscape(origin+localizedRoute(route,alt))+'" />'
   );
   alternates.push('    <xhtml:link rel="alternate" hreflang="x-default" href="'+xmlEscape(origin+localizedRoute(route,'ca'))+'" />');
   return '  <url>\n    <loc>'+xmlEscape(loc)+'</loc>\n'+alternates.join('\n')+'\n  </url>';
 });
});
fs.writeFileSync(path.join(dist,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'+sitemapUrls.join('\n')+'\n</urlset>\n');

// Validate all internal routes, assets and anchors after translation.
const ids=new Map();
for(const [route,doc] of allDocuments){
  const routeIds=new Set();
  walk(doc,node=>{if(node.attrs){const id=attr(node,'id');if(id)routeIds.add(id)}});
  ids.set(route,routeIds);
}
const errors=[],externalLinks=new Map();
for(const [route,doc] of allDocuments){
  const external=[];
  walk(doc,node=>{
    if(node.tagName!=='a')return;
    const href=attr(node,'href');if(!href)return;
    if(/^https?:\/\//.test(href)){
      // For link-integrity checks only, Spanish-language UOC versions
      // correspond to the same Catalan videos (all other links must match).
      let comparable=href;
      for(const [caId,esId] of spanishVideoIds)comparable=comparable.replaceAll(esId,caId);
      external.push(comparable);return
    }
    if(href.startsWith('mailto:')||href.startsWith('tel:'))return;
    if(href.startsWith('#')){
      const fragment=decodeURIComponent(href.slice(1));
      if(fragment&&!ids.get(route)?.has(fragment))errors.push(route+' → ancoratge inexistent '+href);
      return;
    }
    if(!href.startsWith('/'))return;
    const [raw,hash='']=href.split('#');
    const pathname=raw.split('?')[0],fragment=decodeURIComponent(hash);
    if(publicAsset(pathname)||/\.[a-z0-9]+$/i.test(pathname)){
      if(!fs.existsSync(path.join(dist,pathname.slice(1))))errors.push(route+' → fitxer inexistent '+pathname);
      return;
    }
    const slug=pathname.endsWith('/')?pathname:pathname+'/';
    if(!ids.has(slug))errors.push(route+' → pàgina inexistent '+slug);
    else if(fragment&&!ids.get(slug)?.has(fragment))errors.push(route+' → àncora inexistent '+slug+'#'+fragment);
  });
  externalLinks.set(route,external.sort().join('\n'));
}
for(const file of pages){
  const original=externalLinks.get(localizedRoute(currentRoute(file),'ca'));
  for(const locale of ['es','en','fr']){
    if(externalLinks.get(localizedRoute(currentRoute(file),locale))!==original){
      errors.push(file+' → no es conserven els enllaços externs a '+locale);
    }
  }
}
// CCD-EP: the official site link and embedded project video must be present in both
// project sections, with translated labels, in every published language.
const ccdLabels = {
  ca: ['Web oficial del projecte','Vídeo de presentació del projecte','Veure el vídeo al web del projecte'],
  es: ['Web oficial del proyecto','Vídeo de presentación del proyecto','Ver el vídeo en la web del proyecto'],
  en: ['Official project website','Project introduction video','Watch the video on the project website'],
  fr: ['Site officiel du projet','Vidéo de présentation du projet','Voir la vidéo sur le site du projet']
};
for(const locale of locales) {
  for(const page of ['', 'projectes/']) {
    const route=localizedRoute(page,locale);
    const media=[];
    if(allDocuments.has(route)) walk(allDocuments.get(route),node=>{
      if((attr(node,'class')||'').split(/\s+/).includes('ccd-project-media'))media.push(node);
    });
    if(media.length!==1){errors.push(route+' → falta el bloc de vídeo CCD-EP');continue;}
    const nodes=[];
    walk(media[0],node=>nodes.push(node));
    const labelOf=node=>norm((node?.childNodes||[]).filter(n=>n.nodeName==='#text').map(n=>n.value).join(' '));
    const link=nodes.find(node=>node.tagName==='a'&&attr(node,'href')==='https://social-sciences.education/');
    const video=nodes.find(node=>node.tagName==='video');
    const fallback=nodes.find(node=>node.tagName==='a'&&attr(node,'href')==='https://social-sciences.education/#video-presentacion');
    if(!link||labelOf(link)!==ccdLabels[locale][0])errors.push(route+' → enllaç CCD-EP absent o sense traduir');
    if(!video||attr(video,'aria-label')!==ccdLabels[locale][1]||attr(video,'controls')===undefined||attr(video,'playsinline')===undefined||
       !video.childNodes?.some(node=>node.tagName==='source'&&attr(node,'src')==='https://social-sciences.education/ccd-ep-presentacion.mp4'&&attr(node,'type')==='video/mp4'))
      errors.push(route+' → vídeo CCD-EP absent o incorrecte');
    if(!fallback||labelOf(fallback)!==ccdLabels[locale][2])errors.push(route+' → alternativa del vídeo CCD-EP absent o sense traduir');
  }
}

// Regression checks: all four localizations must include correctly translated lab resources.
const labTexts = {
  ca: ['Explora les set activitats','Una plaça, quatre mirades.','Per seguir exercitant el pensament crític','Els avisos no parlaven només de soroll','La retirada de sis bancs afecta persones sense llar que no han estat escoltades','Explora el llibre de GREDICS','Un recurs meravellós per treballar la multiperspectiva','Llegir el llibre complet (PDF)'],
  es: ['Explora las siete actividades','Una plaza, cuatro miradas.','Para seguir ejercitando el pensamiento crítico','Los avisos no hablaban solo de ruido','La retirada de seis bancos afecta a personas sin hogar que no han sido escuchadas','Explora el libro de GREDICS','Un recurso maravilloso para trabajar la multiperspectiva','Leer el libro completo (PDF)'],
  en: ['Explore the seven activities','One square, four perspectives.','To keep practising critical thinking','The reports were not just about noise','Removal of six benches affects unhoused people who have not been heard',"Explore GREDICS's book",'A wonderful resource for teaching multiple perspectives','Read the full book (PDF)'],
  fr: ['Découvrir les sept activités','Une place, quatre regards.','Pour continuer à exercer l’esprit critique','Les signalements ne portaient pas seulement sur le bruit',"Le retrait de six bancs touche des personnes sans abri qui n'ont pas été entendues",'Découvrir le livre de GREDICS','Une ressource remarquable pour travailler la multiperspectivité','Lire le livre intégral (PDF)']
};
for(const locale of locales) {
  const doc=allDocuments.get(localizedRoute('',locale));
  if(!doc){errors.push(locale+' → no existeix la portada localitzada');continue;}
  let textContent='';
  walk(doc,node=>{if(node.nodeName==='#text'&&!['script','style'].includes(node.parentNode?.tagName))textContent+=' '+node.value;});
  const normalized=norm(textContent);
  if(locale==='en') {
    for(const label of ['Disrupt the commonplace','Social issues']) {
      if(!normalized.includes(label))errors.push('en → dimensió mal traduïda: '+label);
    }
    if(normalized.includes('Relevant social issues')||normalized.includes('Question the commonplace'))
      errors.push('en → hi ha títols antics al laboratori');
  }
  // A shared, visible call-to-action must link to the detailed academic biography in each locale.
  const journeyLinks=[];
  walk(doc,node=>{
    if(node.tagName==='a' && (attr(node.parentNode,'class')||'').split(/\s+/).includes('about-journey-link')) journeyLinks.push(node);
  });
  if(journeyLinks.length!==1) errors.push(locale+' → academic biography CTA must appear once');
  else {
    const expected=localizedRoute('sobre-mi/',locale);
    if(attr(journeyLinks[0],'href')!==expected) errors.push(locale+' → academic biography CTA links to '+attr(journeyLinks[0],'href')+' instead of '+expected);
    const labels={ca:'Coneix la meva trajectòria acadèmica',es:'Conoce mi trayectoria académica',en:'Explore my academic background',fr:'Découvrir mon parcours académique'};
    let label='';
    walk(journeyLinks[0],node=>{if(node.nodeName==='#text')label+=' '+node.value;});
    if(!norm(label).includes(labels[locale])) errors.push(locale+' → academic biography CTA untranslated');
  }
  const videoIds=new Set();
  walk(doc,node=>{const videoId=attr(node,'data-video-id');if(videoId)videoIds.add(videoId)});
  for(const expected of [...(locale==='ca'?spanishVideoIds.keys():spanishVideoIds.values()),'osDMuTI0UKs']) {
    if(!videoIds.has(expected))errors.push(locale+' → vídeo UOC incorrecte: '+expected);
  }
  for(const snippet of labTexts[locale]) {
    if(!normalized.includes(snippet))errors.push(locale+' → text del laboratori pendent: '+snippet);
  }
  for(const id of ['questionar-allo-comu','multiperspectiva','problemes-socials-rellevants']) {
    if(!ids.get(localizedRoute('',locale))?.has(id))errors.push(locale+' → desplegable absent: '+id);
  }
}
if(errors.length){
 console.error('ERRORS D’ENLLAÇOS, ANCORATGES O IDIOMES:\n'+errors.join('\n'));process.exit(1);
}
console.log('i18n: desplegables del laboratori i textos dels quatre idiomes verificats.');
console.log('i18n: '+pages.length+' pàgines × '+locales.length+' idiomes = '+(pages.length*locales.length)+' pàgines verificades.');
console.log('i18n: tots els enllaços interns, fitxers locals, ancoratges i enllaços externs preservats.');
for(const locale of ['es','en','fr']) {
 const list=[...untranslated[locale]].sort();
 console.log('i18n '+locale+': '+(known.size)+' entrades de traducció; '+list.length+' textos sense correspondència explícita.');
 if(list.length)console.log('i18n '+locale+' mostres: '+list.slice(0,20).join(' | '));
}
