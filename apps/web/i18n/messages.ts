import type { Language } from '@winelkar/validation'
export const messages = {
  en: {
    city: 'Sfax, Tunisia',
    title: 'Find your bus in Sfax',
    intro: 'Choose your language to get started.',
    language: 'Language',
    save: 'Continue',
    welcome: 'Language saved',
    brand: 'WinElKar',
    art: 'A green bus by the walls of Sfax',
  },
  fr: {
    city: 'Sfax, Tunisie',
    title: 'Trouvez votre bus à Sfax',
    intro: 'Choisissez votre langue pour commencer.',
    language: 'Langue',
    save: 'Continuer',
    welcome: 'Langue enregistrée',
    brand: 'WinElKar',
    art: 'Un bus vert devant les remparts de Sfax',
  },
  ar: {
    city: 'صفاقس، تونس',
    title: 'لوّج على كارك في صفاقس',
    intro: 'اختار اللغة اللي تحبّها باش تبدأ.',
    language: 'اللغة',
    save: 'واصل',
    welcome: 'تمّ حفظ اللغة',
    brand: 'وين الكار',
    art: 'حافلة خضراء قدّام سور صفاقس',
  },
} satisfies Record<Language, Record<string, string>>
