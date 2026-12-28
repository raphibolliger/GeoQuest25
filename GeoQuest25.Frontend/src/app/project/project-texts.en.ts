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
    lead: 'After 25 years of playing handball, I tore my ACL during the pandemic and decided it was time to hang up my shoes. And suddenly, I had quite a bit of free time on my hands.',
    journey: [
      'Back in my handball days, I did a lot of running and cycling as part of my training. By then, I knew the area around my home like the back of my hand. So when I started looking for a new sporting challenge, I figured I might as well discover some new places and routes along the way.',
      "In 2024, I set myself the challenge of going all the way around every major lake in Switzerland. Once I'd done that, the obvious question was… what's next?",
      'How about visiting every single municipality in Switzerland and Liechtenstein?',
      "It was the perfect opportunity to combine two of my interests – sport and software development. My sports watch had been tracking my routes since 2017, so I already had several years' worth of GPS data to work with and could figure out where I'd already been.",
      "Originally, I planned to visit them all by the end of 2025. Turns out I'd been a little optimistic. By the end of the year, there were still quite a few gaps on the map.",
      "To be fair, I wasn't particularly strict about what counted as a visit. I didn't have to make it to the village centre. Sometimes I barely crossed the municipal boundary. And yes, on more than one occasion, I cycled all the way up a remote mountain valley, only to turn around 100 metres after crossing the boundary.",
      "Of course, I didn't always start from my doorstep either. I'd often take the train or drive to a particular region and do several activities while I was there.",
    ],
    lastMunicipality: `On ${date(statistics.latestVisit.date)}, I finally made it. ${statistics.latestVisit.name} in Valais was the last of the ${number(statistics.areas)} municipalities in Switzerland and Liechtenstein on my list.`,
    outlook: [
      "Over the past few years, I've had the chance to explore the whole of Switzerland and have come across surprisingly few places I didn't like.",
      "But I'm not quite done with Switzerland yet. There are still a few municipalities I've barely set foot in that I'd love to explore properly, gradually filling in the remaining gaps on the map. This time, though, with no particular goal in mind and, most importantly, no deadline.",
      "And what's next? Honestly, I have no idea yet.",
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
