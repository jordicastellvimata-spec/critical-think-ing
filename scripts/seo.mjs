import { articlePages, articleText } from '../src/data/articlePages.mjs';
// SEO editorial metadata for the five indexable pages in four languages.
export const seoPages = {
  "": {
    "ca": {
      "title": "Jordi Castellví Mata | Pensament crític i ciències socials",
      "description": "Web acadèmica de Jordi Castellví Mata, investigador a la UAB. Didàctica de les ciències socials, pensament crític, educació democràtica i publicacions."
    },
    "es": {
      "title": "Jordi Castellví Mata | Pensamiento crítico y educación",
      "description": "Web académica de Jordi Castellví Mata, investigador de la UAB. Didáctica de las ciencias sociales, pensamiento crítico, educación democrática y publicaciones."
    },
    "en": {
      "title": "Jordi Castellví Mata | Critical Thinking & Social Studies",
      "description": "Academic website of Jordi Castellví Mata, a researcher at UAB. Social studies education, critical thinking, democratic citizenship and research publications."
    },
    "fr": {
      "title": "Jordi Castellví Mata | Pensée critique et sciences sociales",
      "description": "Site académique de Jordi Castellví Mata, chercheur à l’UAB. Didactique des sciences sociales, pensée critique, éducation démocratique et publications."
    }
  },
  "publicacions/": {
    "ca": {
      "title": "Publicacions científiques | Jordi Castellví Mata",
      "description": "Articles i llibres de Jordi Castellví Mata sobre didàctica de les ciències socials, pensament crític, discursos d’odi i educació democràtica."
    },
    "es": {
      "title": "Publicaciones científicas | Jordi Castellví Mata",
      "description": "Artículos y libros de Jordi Castellví Mata sobre didáctica de las ciencias sociales, pensamiento crítico, discursos de odio y educación democrática."
    },
    "en": {
      "title": "Academic Publications | Jordi Castellví Mata",
      "description": "Research articles and books by Jordi Castellví Mata on social studies education, critical thinking, hate speech and democratic education."
    },
    "fr": {
      "title": "Publications scientifiques | Jordi Castellví Mata",
      "description": "Articles scientifiques et ouvrages de Jordi Castellví Mata sur la didactique des sciences sociales, la pensée critique et l’éducation démocratique."
    }
  },
  "projectes/": {
    "ca": {
      "title": "Projectes de recerca i transferència | Jordi Castellví Mata",
      "description": "Projectes de recerca de Jordi Castellví Mata sobre ciutadania democràtica i pensament crític, formació del professorat i iniciatives editorials."
    },
    "es": {
      "title": "Proyectos de investigación | Jordi Castellví Mata",
      "description": "Proyectos de Jordi Castellví Mata sobre ciudadanía democrática y pensamiento crítico, formación del profesorado e iniciativas editoriales."
    },
    "en": {
      "title": "Research Projects & Outreach | Jordi Castellví Mata",
      "description": "Research projects led or supported by Jordi Castellví Mata in democratic citizenship, critical thinking, teacher education and academic outreach."
    },
    "fr": {
      "title": "Projets de recherche | Jordi Castellví Mata",
      "description": "Projets de recherche de Jordi Castellví Mata sur la citoyenneté démocratique, la pensée critique, la formation des enseignants et la diffusion scientifique."
    }
  },
  "laboratori/": {
    "ca": {
      "title": "Laboratori de Pensament Crític | Jordi Castellví Mata",
      "description": "Recursos, activitats i preguntes per treballar el pensament crític, la multiperspectiva i els problemes socials rellevants a l’aula."
    },
    "es": {
      "title": "Laboratorio de Pensamiento Crítico | Jordi Castellví Mata",
      "description": "Recursos, actividades y preguntas para trabajar el pensamiento crítico, las múltiples perspectivas y los problemas sociales relevantes en el aula."
    },
    "en": {
      "title": "Critical Thinking Lab | Jordi Castellví Mata",
      "description": "Resources, activities and questions for teaching critical thinking, multiple perspectives and socially relevant issues in the classroom."
    },
    "fr": {
      "title": "Laboratoire de pensée critique | Jordi Castellví Mata",
      "description": "Ressources, activités et questions pour enseigner la pensée critique, la multiperspectivité et les questions socialement vives en classe."
    }
  },
  "sobre-mi/": {
    "ca": {
      "title": "Jordi Castellví Mata | Perfil acadèmic i trajectòria",
      "description": "Perfil acadèmic de Jordi Castellví Mata, professor de la UAB i investigador en didàctica de les ciències socials, ciutadania i educació democràtica."
    },
    "es": {
      "title": "Jordi Castellví Mata | Perfil académico y trayectoria",
      "description": "Trayectoria académica de Jordi Castellví Mata, profesor de la UAB e investigador en didáctica de las ciencias sociales y educación democrática."
    },
    "en": {
      "title": "Jordi Castellví Mata | Academic Profile & Biography",
      "description": "Academic profile of Jordi Castellví Mata, lecturer and researcher at UAB, specialising in social studies education, citizenship and democratic education."
    },
    "fr": {
      "title": "Jordi Castellví Mata | Profil académique",
      "description": "Parcours de Jordi Castellví Mata, enseignant-chercheur à l’UAB, spécialisé en didactique des sciences sociales, citoyenneté et éducation démocratique."
    }
  }
};

for (const article of Object.values(articlePages)) {
  seoPages['publicacions/'+article.slug+'/'] = Object.fromEntries(['ca','es','en','fr'].map(locale => {
    const { title, description }=articleText(article,locale);
    return [locale,{title,description}];
  }));
}
