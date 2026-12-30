export type Photo = {
  id: string;
  name: string;
  category: string;
  category_en: string;
  alt: string;
  w: number;
  h: number;
  src: string;
};

export type HomeData = {
  studio: {
    name: string;
    tagline: string;
    selected_title: string;
    selected_title_en: string;
  };
  navigation: { href: string; label: string }[];
  slides: Photo[];
  selected: Photo[];
};

export type PortfolioData = { categories: string[]; photos: Photo[] };

export const number = (n: number) => String(n).padStart(2, '0');
