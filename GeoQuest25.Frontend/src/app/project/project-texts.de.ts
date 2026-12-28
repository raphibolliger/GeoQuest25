import { statistics } from '../map-data';
import { formatDate, formatNumber } from '../shared/format';
import { newMunicipalitiesIn, newMunicipalitiesUntil } from './milestones';
import { ProjectTexts } from './project-texts';

const locale = 'de-CH';
const number = (value: number) => formatNumber(value, locale);
const date = (value: string) => formatDate(value, locale);

export const germanProjectTexts: ProjectTexts = {
  backToMap: 'Zur Karte',
  title: 'Sportlich in jeder Gemeinde der Schweiz',
  subtitle: 'und Liechtenstein',
  introduction: [
    'GeoQuest ist mein persönliches Projekt mit einem einfachen Ziel: jede Gemeinde der Schweiz und Liechtensteins beim Sport besuchen.',
    `Die erste Aufzeichnung stammt vom ${date(statistics.firstVisit.date)} aus ${statistics.firstVisit.name}. Die letzte fehlende Gemeinde war am ${date(statistics.latestVisit.date)} ${statistics.latestVisit.name}.`,
  ],
  figures: {
    municipalities: 'Gemeinden',
    activities: 'Aktivitäten',
    days: 'Tage mit Sport',
    kilometers: 'Kilometer',
    climbMeters: 'Höhenmeter',
    hours: 'Stunden in Bewegung',
  },
  figuresNote: 'Alle Angaben ohne Liftfahrten.',
  video: {
    title: 'Das Video',
    description: 'In 90 Sekunden füllt sich die Karte, Gemeinde für Gemeinde, in der Reihenfolge der Besuche.',
    comingSoon: 'Das Video folgt in Kürze',
    play: 'Video abspielen',
    connectionNote: 'Erst beim Abspielen wird eine Verbindung zu YouTube aufgebaut.',
  },
  story: {
    title: 'Die Geschichte',
    paragraphs: [
      `In den ersten Jahren kamen die Gemeinden nebenbei zusammen. Ende 2023 waren es ${number(newMunicipalitiesUntil(2023))}. Danach ging es schnell: ${number(newMunicipalitiesIn(2024))} neue Gemeinden im Jahr 2024, ${number(newMunicipalitiesIn(2025))} im Jahr 2025 und die letzten ${number(newMunicipalitiesIn(2026))} im Jahr 2026.`,
      `Diese Karte zeigte, welche Gemeinden noch fehlten. Daraus entstanden Touren, die möglichst viele davon verbinden. Am besten Tag, dem ${date(statistics.recordDay.date)}, kamen so ${number(statistics.recordDay.municipalities)} neue Gemeinden zusammen.`,
      'Die meisten Gemeinden habe ich mit dem Velo erreicht. Dazu kamen Touren zu Fuss, auf dem Snowboard und auf Langlaufski.',
    ],
    chartTitle: 'Neue Gemeinden pro Jahr',
  },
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
        question: 'Wie wurden die Touren geplant?',
        answer:
          'Mit einem Routenplaner und dieser Karte. Auf meinen eigenen Geräten zeigt sie auch die geplanten Routen. Solange noch Gemeinden fehlten, war so schon vor dem Start sichtbar, welche davon eine Tour abdeckt. Für Touren entlang von Flüssen gibt es die Kartenansicht «Gewässer».',
      },
      {
        question: 'Womit wurden die Routen aufgezeichnet?',
        answer:
          'Alle Aktivitäten sind in Apple Health gespeichert. Die App HealthFit exportiert sie automatisch als GPX-Dateien, also als Folge von GPS-Punkten mit Zeit und Höhe.',
      },
      {
        question: 'Warum sehe ich die Routen nur als Bild?',
        answer: 'Die genauen GPS-Daten bleiben privat. Das Bild «Alle Routen» im Menü zeigt trotzdem jede Tour im Überblick. Ein Bildpunkt entspricht dabei rund 230 Metern.',
      },
      {
        question: 'Woher kommen die Gemeindegrenzen und das Gelände?',
        answer:
          'Die Gemeindegrenzen sind offene Daten von swisstopo. Der Kartenhintergrund kommt von Mapbox, das 3D-Gelände von Mapterhorn. In der Ansicht «Gewässer» stammen die Bäche von swisstopo und die grossen Flüsse Europas von Natural Earth.',
      },
      {
        question: 'Wie kommt eine neue Aktivität auf die Karte?',
        answer:
          'Die GPX-Datei landet in meiner Dropbox. Ein Programm vergleicht alle Dateien mit den Gemeindegrenzen und erstellt daraus die Daten für die Karte. Danach wird die Webseite neu gebaut und veröffentlicht. Das dauert rund sechs Minuten.',
      },
      {
        question: 'Womit ist die Webseite gebaut?',
        answer:
          'Die Webseite verwendet Angular und Mapbox GL JS, das Programm für die Daten .NET. Einen eigenen Server braucht es nicht: GitHub Actions baut die Seite, GitHub Pages stellt sie bereit. Der ganze Quellcode ist öffentlich.',
      },
      {
        question: 'Wie ist das Video entstanden?',
        answer:
          'Das Video ist mit Remotion programmiert statt von Hand geschnitten. Jedes einzelne Bild wird aus den aufgezeichneten Aktivitäten berechnet, und alle Zahlen stammen direkt aus den Daten.',
      },
    ],
  },
  sources: {
    title: 'Quellen und Dank',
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
