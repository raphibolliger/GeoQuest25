import { statistics } from '../map-data';
import { formatDate, formatNumber } from '../shared/format';
import { ProjectTexts } from './project-texts';

const locale = 'de-CH';
const number = (value: number) => formatNumber(value, locale);
const date = (value: string) => formatDate(value, locale);

export const germanProjectTexts: ProjectTexts = {
  backToMap: 'Zur Karte',
  idea: {
    title: 'Projektidee',
    lead: 'Nach 25 Jahren Handball und einem Kreuzbandriss während der Corona-Zeit entschied ich mich, nicht weiterzuspielen.',
    paragraphs: [
      'Plötzlich hatte ich viel Zeit und suchte nach Alternativen. Die Umgebung zu Hause kannte ich von vielen Bike- und Joggingrunden schon fast auswendig. So entstand die Idee, immer wieder neue Routen und Orte zu suchen. 2024 ging es los: Ich umrundete jeden grösseren Schweizer See einmal komplett.',
      '2025 kam dann die Idee, jede Gemeinde der Schweiz und Liechtensteins einmal zu besuchen. So konnte ich das Sportliche auch gleich mit Software verbinden. Als Grundlage dienten meine Aufzeichnungen, die bis 2017 zurückreichen. Erst seit damals zeichnet meine Sportuhr auch die Routen auf.',
      `Mein Ziel war, bis Ende 2025 alle Gemeinden abzuschliessen. Diese Herausforderung war dann doch etwas gross, und etliche blieben übrig. Am ${date(statistics.latestVisit.date)} konnte ich mit ${statistics.latestVisit.name} schliesslich die letzte besuchen. Für die Gemeindegrenzen gilt weiterhin der Stand von Anfang 2025.`,
      'Nicht jede Gemeinde habe ich im Zentrum besucht. Manche habe ich nur kurz gestreift. Und auf mancher Bergfahrt ins hinterste Tal bin ich schon 100 Meter nach der Gemeindegrenze wieder umgekehrt.',
      'Auch bin ich nicht immer zu Hause gestartet. Oft reiste ich mit dem Zug oder dem Auto in eine Region und absolvierte dort gleich mehrere Touren.',
    ],
  },
  figures: {
    municipalities: 'Gemeinden',
    activities: 'Aktivitäten',
    days: 'Tage mit Sport',
    kilometers: 'Kilometer',
    climbMeters: 'Höhenmeter',
    hours: 'Stunden in Bewegung',
  },
  figuresNote: 'Alle Angaben ohne Liftfahrten. Mitgezählt sind auch unzählige Trainingsrunden rund um mein Zuhause, denn längst nicht jede Tour führte in eine neue Gemeinde.',
  video: {
    title: 'Das Video',
    comingSoon: 'Das Video folgt in Kürze',
    play: 'Video abspielen',
  },
  photos: { title: 'Fotos von unterwegs', pause: 'Fotos anhalten', play: 'Fotos abspielen' },
  sportsTitle: 'Aktivitäten nach Sportart',
  questions: {
    title: 'Fragen und Antworten',
    entries: [
      {
        question: 'Wann zählt eine Gemeinde als besucht?',
        answer: `Sobald mindestens ein aufgezeichneter GPS-Punkt innerhalb ihrer Grenzen liegt. Wie lange der Besuch dauerte, spielt keine Rolle. Ein Programm prüft das automatisch für alle ${number(statistics.activities)} Aktivitäten.`,
      },
      {
        question: `Warum ${number(statistics.areas)} Gemeinden, wenn die Schweiz weniger hat?`,
        answer: `Die Schweiz hat in den verwendeten Daten ${number(statistics.swissMunicipalities)} Gemeinden, Liechtenstein ${number(statistics.liechtensteinMunicipalities)}. Dazu kommen Büsingen am Hochrhein (Deutschland) und Campione d'Italia (Italien), die beide von der Schweiz umschlossen sind. Die letzten drei sind Gebiete ohne eigene Gemeinde: zwei im Tessin, die sich je zwei Gemeinden teilen, und der Staatswald Galm im Kanton Freiburg.`,
      },
      {
        question: 'Was passiert, wenn Gemeinden fusionieren?',
        answer:
          'Die Karte verwendet die Gemeindegrenzen vom Januar 2025. Fusionen seither sind darin noch nicht enthalten. Sobald neue Grenzen eingelesen werden, zählt eine fusionierte Gemeinde automatisch als besucht, weil ihre Teile schon besucht sind.',
      },
      {
        question: 'Welche Sportarten zählen, und zählen Bergbahnen mit?',
        answer:
          'Es zählt jede Sportart im Freien, die mit GPS aufgezeichnet wurde. Liftfahrten beim Snowboarden sind in Kilometern, Höhenmetern und Stunden nicht enthalten. Eine Gemeinde, die dabei nur mit dem Lift überquert wurde, gilt trotzdem als besucht.',
      },
      {
        question: 'Warum sehe ich die Routen nicht genauer?',
        answer:
          'Die genauen GPS-Daten bleiben privat. Auf der Karte liegt deshalb nur ein grobes Bild aller Touren: Ein Bildpunkt entspricht rund 100 Metern, und aus der Nähe wird das Bild ausgeblendet. Im Menü kannst du es unter «Alle Routen» ausschalten.',
      },
      {
        question: 'Woher kommen die Gemeindegrenzen und das Gelände?',
        answer:
          'Die Gemeindegrenzen sind offene Daten von swisstopo. Der Kartenhintergrund kommt von Mapbox, das 3D-Gelände von Mapterhorn. In der Ansicht «Gewässer» stammen die Bäche von swisstopo und die grossen Flüsse Europas von Natural Earth.',
      },
    ],
  },
  sources: {
    title: 'Quellen',
    entries: [
      { name: 'swisstopo', url: 'https://www.swisstopo.admin.ch/de/landschaftsmodell-swissboundaries3d', description: 'Gemeindegrenzen, Gewässernetz und das Relief im Video' },
      { name: 'Mapbox', url: 'https://www.mapbox.com/about/maps/', description: 'Kartenhintergrund, mit Daten von OpenStreetMap' },
      { name: 'Mapterhorn', url: 'https://mapterhorn.com/attribution', description: '3D-Gelände' },
      { name: 'Natural Earth', url: 'https://www.naturalearthdata.com/', description: 'Grosse Flüsse Europas' },
      { name: 'Scott Buckley', url: 'https://www.scottbuckley.com.au', description: 'Musik im Video: «Pathfinder», gekürzt, CC BY 4.0' },
      { name: 'GitHub', url: 'https://github.com/raphibolliger/GeoQuest25', description: 'Quellcode dieser Webseite' },
    ],
  },
};
