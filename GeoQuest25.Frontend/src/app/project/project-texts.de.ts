import { statistics } from '../map-data';
import { formatDate, formatNumber } from '../shared/format';
import { ProjectTexts } from './project-texts';

const locale = 'de-CH';
const number = (value: number) => formatNumber(value, locale);
const date = (value: string) => formatDate(value, locale);

export const germanProjectTexts: ProjectTexts = {
  backToMap: 'Zur Karte',
  idea: {
    title: 'Wie alles begann',
    lead: 'Nach 25 Jahren Handball und einem Kreuzbandriss während der Corona-Zeit entschied ich mich, die Handballschuhe an den Nagel zu hängen. Und plötzlich hatte ich ziemlich viel Freizeit.',
    journey: [
      'Schon während meiner Handballzeit war ich fürs Training oft mit dem Bike oder joggend unterwegs. Die Gegend rund um mein Zuhause kannte ich deshalb schon fast auswendig. Auf der Suche nach einer sportlichen Alternative wollte ich also auch gleich neue Orte und Routen entdecken.',
      '2024 nahm ich mir deshalb vor, jeden grösseren See der Schweiz einmal komplett zu umrunden. Als das geschafft war, stellte sich die Frage, was ich als Nächstes machen könnte.',
      'Wie wäre es eigentlich, jede einzelne Gemeinde der Schweiz und Liechtensteins einmal zu besuchen?',
      'Damit liessen sich auch gleich zwei meiner Interessen verbinden – Sport und Softwareentwicklung. Da meine Sportuhr seit 2017 auch die zurückgelegten Routen aufzeichnet, konnte ich bereits auf einige Jahre an Aktivitäten zurückgreifen und herausfinden, wo ich überall schon gewesen war.',
      'Ursprünglich wollte ich bis Ende 2025 alle Gemeinden besucht haben. Dass ich mich da etwas verschätzt hatte, zeigte sich spätestens Ende Jahr, als auf der Karte noch etliche Gemeinden fehlten.',
      'Ganz so streng nahm ich es mit dem Besuchen übrigens nicht. Ins Dorfzentrum musste ich dafür nicht unbedingt. Manchmal streifte ich eine Gemeinde auch nur kurz. Und so kam es durchaus vor, dass ich mit dem Velo bis ins hinterste Tal hochfuhr, um 100 Meter nach der Gemeindegrenze wieder umzudrehen.',
      'Natürlich startete ich auch nicht jede Tour vor meiner Haustür. Oft reiste ich mit dem Zug oder dem Auto in eine Region und unternahm dort gleich mehrere Touren.',
    ],
    lastMunicipality: `Am ${date(statistics.latestVisit.date)} war es dann so weit. Mit ${statistics.latestVisit.name} im Wallis besuchte ich die letzte der ${number(statistics.areas)} Gemeinden der Schweiz und Liechtensteins.`,
    outlook: [
      'In den letzten Jahren durfte ich die ganze Schweiz kennenlernen und habe dabei erstaunlich wenige Orte entdeckt, an denen es mir nicht gefallen hat.',
      'Ganz fertig bin ich mit der Schweiz aber noch nicht. Die eine oder andere Gemeinde, die ich bisher nur kurz gestreift habe, möchte ich noch etwas genauer erkunden und so nach und nach die letzten Lücken auf der Karte schliessen. Diesmal allerdings ohne festes Ziel und vor allem ohne Zeitdruck.',
      'Und was kommt als Nächstes? Das weiss ich selber noch nicht.',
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
