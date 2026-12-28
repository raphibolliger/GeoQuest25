import { statistics } from '../map-data';
import { formatDate, formatNumber } from '../shared/format';
import { ProjectTexts } from './project-texts';

const locale = 'en-GB';
const number = (value: number) => formatNumber(value, locale);
const date = (value: string) => formatDate(value, locale);

export const englishProjectTexts: ProjectTexts = {
  backToMap: 'Back to the map',
  idea: {
    title: 'How it all began',
    lead: 'After 25 years of handball and a torn cruciate ligament during the Covid period, I decided to hang up my handball shoes. And suddenly I had quite a lot of free time.',
    journey: [
      'Even in my handball days, I often went out on my bike or for a run as part of my training. So I already knew the area around my home almost by heart. While looking for another sport, I therefore wanted to discover new places and routes as well.',
      'That is why I set out in 2024 to go all the way around every larger lake in Switzerland once. When that was done, the question was what to do next.',
      'How about visiting every single municipality of Switzerland and Liechtenstein once?',
      'It was also a way to combine two of my interests: sports and software development. My sports watch has recorded my routes since 2017, so I could already draw on several years of activities and find out where I had been so far.',
      'Originally, I wanted to have visited all municipalities by the end of 2025. That I had misjudged this a little became clear by the end of that year at the latest, when quite a few municipalities were still missing on the map.',
      'By the way, I was not all that strict about what counts as a visit. I did not necessarily have to reach the village center. Sometimes I only touched a municipality briefly. And so it did happen that I rode my bike all the way up to the far end of a valley, only to turn around 100 meters after the municipal border.',
      'Of course, not every tour started at my front door. I often traveled to a region by train or car and did several tours there.',
    ],
    lastMunicipality: `On ${date(statistics.latestVisit.date)}, the time had come. With ${statistics.latestVisit.name} in Valais, I visited the last of the ${number(statistics.areas)} municipalities of Switzerland and Liechtenstein.`,
    outlook: [
      'Over the past few years I got to know all of Switzerland, and I found surprisingly few places that I did not like.',
      'But I am not quite done with Switzerland yet. There are a few municipalities I have only touched briefly so far that I would like to explore a little more closely, gradually filling the last gaps on the map. This time, however, without a fixed goal and above all without any time pressure.',
      'And what comes next? I do not know yet myself.',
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
