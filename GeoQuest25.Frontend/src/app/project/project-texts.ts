export interface Question {
  question: string;
  answer: string;
}

export interface Source {
  name: string;
  url: string;
  description: string;
}

export interface ProjectTexts {
  backToMap: string;
  idea: { title: string; lead: string; journey: string[]; lastMunicipality: string; outlook: string[] };
  figures: { municipalities: string; activities: string; days: string; kilometers: string; climbMeters: string; hours: string };
  figuresNote: string;
  video: { title: string; play: string };
  photos: { title: string; previous: string; next: string; pause: string; play: string };
  sportsTitle: string;
  questions: { title: string; entries: Question[] };
  sources: { title: string; entries: Source[] };
}
