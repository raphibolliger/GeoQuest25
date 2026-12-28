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
  introduction: [
    'GeoQuest is my personal project with a simple goal: to visit every municipality of Switzerland and Liechtenstein while doing sports.',
    `The first recording is from ${date(statistics.firstVisit.date)} in ${statistics.firstVisit.name}. The last missing municipality was ${statistics.latestVisit.name} on ${date(statistics.latestVisit.date)}.`,
  ],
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
  story: {
    title: 'The story',
    paragraphs: [
      `In the first years, municipalities were added along the way. By the end of 2023 there were ${number(newMunicipalitiesUntil(2023))}. Then things moved fast: ${number(newMunicipalitiesIn(2024))} new municipalities in 2024, ${number(newMunicipalitiesIn(2025))} in 2025 and the last ${number(newMunicipalitiesIn(2026))} in 2026.`,
      `This map showed which municipalities were still missing. This led to tours that connect as many of them as possible. The best day, ${date(statistics.recordDay.date)}, added ${number(statistics.recordDay.municipalities)} new municipalities.`,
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
        question: 'How were the tours planned?',
        answer:
          'With a route planner and this map. On my own devices it also shows the planned routes. While municipalities were still missing, this made it visible before the start which of them a tour would cover. The map style "Water" helps with tours along rivers.',
      },
      {
        question: 'How were the routes recorded?',
        answer: 'All activities are stored in Apple Health. The app HealthFit exports them automatically as GPX files, a series of GPS points with time and elevation.',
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
      {
        question: 'How does a new activity get onto the map?',
        answer:
          'The GPX file ends up in my Dropbox. A program compares all files with the municipal borders and creates the data for the map. Then the website is built and published again. This takes about six minutes.',
      },
      {
        question: 'How is the website built?',
        answer:
          'The website uses Angular and Mapbox GL JS, the program for the data uses .NET. It needs no server of its own: GitHub Actions builds the site and GitHub Pages serves it. The entire source code is public.',
      },
      {
        question: 'How was the video made?',
        answer:
          'The video is programmed with Remotion instead of being cut by hand. Every single frame is calculated from the recorded activities, and all numbers come straight from the data.',
      },
    ],
  },
  sources: {
    title: 'Sources and credits',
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
