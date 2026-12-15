import type { Network, Stop } from './network'
// All labels and paths are fictional. Do not import into an operational database.
const stops: Stop[] = [
  {
    id: 'a',
    names: { ar: 'بستان اللوز', fr: 'Jardin des Amandiers', en: 'Almond Garden' },
    point: [10.7401, 34.7533],
  },
  {
    id: 'b',
    names: { ar: 'ساحة الياسمين', fr: 'Place du Jasmin', en: 'Jasmine Square' },
    point: [10.7508, 34.7474],
  },
  {
    id: 'c',
    names: { ar: 'باب القمر', fr: 'Porte de la Lune', en: 'Moon Gate' },
    point: [10.7603, 34.7406],
  },
  {
    id: 'd',
    names: { ar: 'حديقة المرجان', fr: 'Parc du Corail', en: 'Coral Park' },
    point: [10.7728, 34.7344],
  },
  {
    id: 'e',
    names: { ar: 'دار النخيل', fr: 'Maison des Palmes', en: 'Palm House' },
    point: [10.7426, 34.7299],
  },
  {
    id: 'f',
    names: { ar: 'مكتبة النجوم', fr: 'Bibliothèque des Étoiles', en: 'Star Library' },
    point: [10.771, 34.7542],
  },
]
export const demo: Network = {
  demo: true,
  stops,
  lines: [
    {
      id: 'garden',
      number: 'D1',
      names: { ar: 'خطّ المرجان', fr: 'Ligne Corail', en: 'Coral line' },
      destination: 'Coral Park',
      direction: '↘',
      stops: ['a', 'b', 'c', 'd'],
      path: [
        [10.7401, 34.7533],
        [10.744, 34.7496],
        [10.7508, 34.7474],
        [10.7556, 34.74396],
        [10.7603, 34.7406],
        [10.7658, 34.7372],
        [10.7728, 34.7344],
      ],
    },
    {
      id: 'palm',
      number: 'D2',
      names: { ar: 'خطّ النخيل', fr: 'Ligne des Palmes', en: 'Palm line' },
      destination: 'Star Library',
      direction: '↗',
      stops: ['e', 'c', 'f'],
      path: [
        [10.7426, 34.7299],
        [10.749, 34.73488],
        [10.7552, 34.7379],
        [10.7603, 34.7406],
        [10.764, 34.7466],
        [10.771, 34.7542],
      ],
    },
  ],
  fixes: [
    {
      id: 'demo-1',
      route: 'garden',
      point: [10.7556, 34.74396],
      heading: 130,
      simulated: true,
      speed: 20,
      recorded: '',
    },
    {
      id: 'demo-2',
      route: 'palm',
      point: [10.749, 34.73488],
      heading: 52,
      simulated: true,
      speed: 25,
      recorded: '',
    },
  ],
}
