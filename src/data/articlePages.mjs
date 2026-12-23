import pages from './articlePages.json' with { type: 'json' };
export const articlePages = pages;
export const articlePageHref = (url) => {
  const doi = url.replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, "");
  const article = articlePages[doi];
  return article ? "/publicacions/"+article.slug+"/" : url;
};
export const articlePageOriginals = [...new Set(Object.values(articlePages).flatMap(a => [a.title,a.authors,a.venue]))];
export const articlePageTranslations = [
  ["Torna a les publicacions","Volver a las publicaciones","Back to publications","Retour aux publications"],
  ["Article de recerca","Artículo de investigación","Research article","Article de recherche"],
  ["Resum","Resumen","Abstract","Résumé"],
  ["Paraules clau","Palabras clave","Keywords","Mots-clés"],
  ["Llegeix l’article original","Lee el artículo original","Read the original article","Lire l’article original"],
  ["Llicència de l’article:","Licencia del artículo:","Article licence:","Licence de l’article :"],
  ["Identitat visual de la revista Frontiers in Education","Identidad visual de la revista Frontiers in Education","Visual identity of Frontiers in Education","Identité visuelle de la revue Frontiers in Education"],
  ["Resum original en castellà","Resumen original en castellano","Original abstract in Spanish","Résumé original en espagnol"],
  ["Resum editorial","Resumen editorial","Editorial summary","Résumé éditorial"],
  ["Temes de l’article","Temas del artículo","Article topics","Thèmes de l’article"]
];

const labels = {
  ca: { volume:'Volum',issue:'Núm.',pages:'Pàg.',article:'Article',abstract:'Resum',summary:'Resum editorial',keywords:'Paraules clau',topics:'Temes de l’article',original:'Resum original publicat.',translated:'Traducció del resum original.',inCopyright:'Resum editorial de l’article. Consulta l’abstract publicat mitjançant el DOI.',nd:'Resum editorial. El resum original es conserva sense modificacions a continuació.',topicsNote:'Temes identificats a partir de l’article; l’editorial no publica una llista de paraules clau.',read:'Article de recerca' },
  es: { volume:'Volumen',issue:'N.º',pages:'Págs.',article:'Artículo',abstract:'Resumen',summary:'Resumen editorial',keywords:'Palabras clave',topics:'Temas del artículo',original:'Resumen original publicado.',translated:'Traducción del resumen original.',inCopyright:'Resumen editorial del artículo. Consulta el abstract publicado mediante el DOI.',nd:'Resumen editorial. El resumen original se conserva sin modificaciones a continuación.',topicsNote:'Temas identificados a partir del artículo; la editorial no publica una lista de palabras clave.',read:'Artículo de investigación' },
  en: { volume:'Volume',issue:'Issue',pages:'pp.',article:'Article',abstract:'Abstract',summary:'Editorial summary',keywords:'Keywords',topics:'Article topics',original:'Original published abstract.',translated:'Translation of the original abstract.',inCopyright:'Editorial summary of the article. The published abstract is available through the DOI.',nd:'Editorial summary. The original abstract is reproduced unchanged below.',topicsNote:'Topics identified from the article; the publisher does not provide an author keyword list.',read:'Research article' },
  fr: { volume:'Volume',issue:'N°',pages:'p.',article:'Article',abstract:'Résumé',summary:'Résumé éditorial',keywords:'Mots-clés',topics:'Thèmes de l’article',original:'Résumé original publié.',translated:'Traduction du résumé original.',inCopyright:'Résumé éditorial de l’article. Le résumé publié est accessible via le DOI.',nd:'Résumé éditorial. Le résumé original est reproduit sans modification ci-dessous.',topicsNote:'Thèmes identifiés à partir de l’article ; la revue ne publie pas de liste de mots-clés.',read:'Article de recherche' },
};
export const articleText = (article, locale) => {
  const t=labels[locale], loc=article.localized[locale];
  const editorial=article.kind==='summary' || article.editorialLocales?.includes(locale);
  const bibliographic = [article.volume && t.volume+' '+article.volume,article.issue && t.issue+' '+article.issue,article.pages && t.pages+' '+article.pages, article.articleNumber && t.article+' '+article.articleNumber].filter(Boolean).join(' · ');
  return {
    ...loc,
    bibliographic,
    heading:editorial?t.summary:t.abstract,
    keywordsHeading:article.topics?t.topics:t.keywords,
    note:article.kind==='summary'?t.inCopyright:editorial?t.nd:loc.original?t.original:t.translated,
    topicsNote:article.topics?t.topicsNote:'',
    originalAbstract:editorial && article.originalAbstract ? article.originalAbstract : '',
    description:t.read+' · '+article.venue+' ('+article.year+'). '+loc.keywords.join(', ')+'.',
    title:article.title+' | critical-think.ing',
  };
};
