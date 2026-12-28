import { statistics } from '../map-data';
import { formatDate, formatNumber } from '../shared/format';
import { newMunicipalitiesIn, newMunicipalitiesUntil } from './milestones';
import { ProjectTexts } from './project-texts';

const locale = 'en-GB';
const number = (value: number) => formatNumber(value, locale);
const date = (value: string) => formatDate(value, locale);

export const englishProjectTexts: ProjectTexts = {
  backToMap: 'Back to the map',
  title: 'Active in every municipality of Switzerland',
  subtitle: 'and Liechtenstein',
  why: {
    title: 'Why every municipality?',
    lead: 'After 25 years of handball, it was suddenly over. A torn cruciate ligament during the Covid period ended my career, and not by choice.',
    paragraphs: [
      'All at once I had a lot of time and was looking for alternatives. That gave me the idea for GeoQuest: visiting every municipality of Switzerland and Liechtenstein while doing sports.',
      'What I really wanted was to avoid always being active in the same place. The unvisited municipalities were just right for that, because they kept giving me good ideas for new routes.',
      `I have been recording my routes with an Apple Watch since 2017. In 2023 I checked for the first time which municipalities I had already been to. The last one, ${statistics.latestVisit.name}, followed on ${date(statistics.latestVisit.date)}.`,
    ],
  },
  figures: {
    municipalities: 'municipalities',
    activities: 'activities',
    days: 'days with sports',
    kilometers: 'kilometers',
    climbMeters: 'meters of ascent',
    hours: 'hours in motion',
  },
  figuresNote: 'All figures exclude lift rides.',
  video: {
    title: 'The video',
    description: 'In 90 seconds the map fills up, one municipality after the other, in the order of the visits. The texts in the video are in German.',
    comingSoon: 'The video is coming soon',
    play: 'Play video',
    connectionNote: 'A connection to YouTube is only made when you play the video.',
  },
  progress: {
    title: 'Year by year',
    paragraphs: [
      `The first recording is from ${date(statistics.firstVisit.date)} in ${statistics.firstVisit.name}. By the end of 2023 there were ${number(newMunicipalitiesUntil(2023))} municipalities.`,
      `Then things moved fast: ${number(newMunicipalitiesIn(2024))} new municipalities in 2024, ${number(newMunicipalitiesIn(2025))} in 2025 and the last ${number(newMunicipalitiesIn(2026))} in 2026. The best day, ${date(statistics.recordDay.date)}, added ${number(statistics.recordDay.municipalities)}.`,
      'I reached most municipalities by bike. Others were added on foot, on a snowboard and on cross-country skis.',
    ],
    chartTitle: 'New municipalities per year',
  },
  sportsTitle: 'Activities by sport',
  questions: {
    title: 'Questions and answers',
    entries: [
      {
        question: 'When does a municipality count as visited?',
        answer: `As soon as at least one recorded GPS point lies within its borders. The length of the visit does not matter. A program checks this automatically for all ${number(statistics.activities)} activities.`,
      },
      {
        question: `Why ${number(statistics.areas)} municipalities when Switzerland has fewer?`,
        answer: `In the data used here, Switzerland has ${number(statistics.swissMunicipalities)} municipalities and Liechtenstein ${number(statistics.liechtensteinMunicipalities)}. Büsingen am Hochrhein (Germany) and Campione d'Italia (Italy) are added because both are surrounded by Switzerland. The last three are areas without a municipality of their own: two in Ticino that are shared by two municipalities each, and the forest Staatswald Galm in the canton of Fribourg.`,
      },
      {
        question: 'What happens when municipalities merge?',
        answer:
          'The map uses the municipal borders of January 2025. Mergers since then are not included yet. As soon as new borders are loaded, a merged municipality counts as visited automatically, because its parts have already been visited.',
      },
      {
        question: 'Which sports count, and do cable cars count too?',
        answer:
          'Every outdoor sport recorded with GPS counts. Lift rides while snowboarding are not part of the kilometers, the ascent and the hours. A municipality that was only crossed on a lift still counts as visited.',
      },
      {
        question: 'Why can I see the routes only as a picture?',
        answer: 'The exact GPS data stays private. The picture "All routes" in the menu still shows every tour at a glance. One pixel covers about 230 meters.',
      },
      {
        question: 'Where do the borders and the terrain come from?',
        answer:
          'The municipal borders are open data by swisstopo. The base map comes from Mapbox, the 3D terrain from Mapterhorn. In the "Water" style, the streams come from swisstopo and the major rivers of Europe from Natural Earth.',
      },
    ],
  },
  sources: {
    title: 'Sources',
    entries: [
      {
        name: 'swisstopo',
        url: 'https://www.swisstopo.admin.ch/en/landscape-model-swissboundaries3d',
        description: 'Municipal borders, water network and the relief in the video',
      },
      { name: 'Mapbox', url: 'https://www.mapbox.com/about/maps/', description: 'Base map, with data by OpenStreetMap' },
      { name: 'Mapterhorn', url: 'https://mapterhorn.com/attribution', description: '3D terrain' },
      { name: 'Natural Earth', url: 'https://www.naturalearthdata.com/', description: 'Major rivers of Europe' },
      { name: 'Scott Buckley', url: 'https://www.scottbuckley.com.au', description: 'Music in the video: "Pathfinder", shortened, CC BY 4.0' },
      { name: 'GitHub', url: 'https://github.com/raphibolliger/GeoQuest25', description: 'Source code of this website' },
    ],
  },
};
