import { statistics } from '../map-data';
import { formatDate, formatNumber } from '../shared/format';
import { ProjectTexts } from './project-texts';

const locale = 'en-GB';
const number = (value: number) => formatNumber(value, locale);
const date = (value: string) => formatDate(value, locale);

export const englishProjectTexts: ProjectTexts = {
  backToMap: 'Back to the map',
  idea: {
    title: 'Project idea',
    lead: 'After 25 years of handball and a torn cruciate ligament during the Covid period, I decided to stop playing.',
    paragraphs: [
      'Suddenly I had a lot of time and was looking for alternatives. After many bike rides and runs, I knew the area around home almost by heart. That led to the idea of always looking for new routes and places. It started in 2024, when I went all the way around every larger Swiss lake once.',
      'In 2025 came the idea of visiting every municipality of Switzerland and Liechtenstein once. It also let me combine sports with software. The basis was my recordings, which go back to 2017. Only since then has my sports watch recorded the routes as well.',
      `My goal was to complete all municipalities by the end of 2025. That challenge turned out to be a bit too big, and quite a few were left over. On ${date(statistics.latestVisit.date)} I finally visited the last one, ${statistics.latestVisit.name}. The municipal borders are still those from the beginning of 2025.`,
      'I did not visit every municipality in its center. Some I only touched briefly. And on some climbs to the far end of a mountain valley, I turned around just 100 meters after the municipal border.',
      'I did not always start from home either. I often traveled to a region by train or car and did several tours there.',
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
  figuresNote: 'All figures exclude lift rides. They include countless training rounds near my home, as by no means every tour led to a new municipality.',
  video: {
    title: 'The video',
    comingSoon: 'The video is coming soon',
    play: 'Play video',
  },
  photos: { title: 'Photos from the tours', pause: 'Pause photos', play: 'Play photos' },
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
        question: 'Why can I not see the routes in more detail?',
        answer:
          'The exact GPS data stays private. That is why the map shows only a rough picture of all tours: one pixel covers about 100 meters, and the picture is hidden up close. You can switch it off in the menu under "All routes".',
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
