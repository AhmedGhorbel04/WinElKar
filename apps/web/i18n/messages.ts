import type { Language } from '@winelkar/validation'
import { labels } from './auth'
import { labels as transit } from '../transit/labels'
export const messages = {
  en: {
    ...labels.en,
    ...transit.en,
    retry: 'Try again',
    city: 'Sfax, Tunisia',
    title: 'Find your bus in Sfax',
    intro: 'Choose your language to get started.',
    language: 'Language',
    save: 'Save',
    welcome: 'Language saved',
    brand: 'WinElKar',
    art: 'A green bus by the walls of Sfax',
  },
  fr: {
    ...labels.fr,
    ...transit.fr,
    retry: 'Réessayer',
    city: 'Sfax, Tunisie',
    title: 'Trouvez votre bus à Sfax',
    intro: 'Choisissez votre langue pour commencer.',
    language: 'Langue',
    save: 'Enregistrer',
    welcome: 'Langue enregistrée',
    brand: 'WinElKar',
    art: 'Un bus vert devant les remparts de Sfax',
  },
  ar: {
    ...labels.ar,
    ...transit.ar,
    retry: 'عاود جرّب',
    city: 'صفاقس، تونس',
    title: 'لوّج على كارك في صفاقس',
    intro: 'اختار اللغة اللي تحبّها باش تبدأ.',
    language: 'اللغة',
    save: 'حفظ',
    welcome: 'تمّ حفظ اللغة',
    brand: 'وين الكار',
    art: 'حافلة خضراء قدّام سور صفاقس',
  },
} satisfies Record<Language, Record<string, string>>
