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
  title: string;
  subtitle: string;
  why: { title: string; lead: string; paragraphs: string[] };
  figures: { municipalities: string; activities: string; days: string; kilometers: string; climbMeters: string; hours: string };
  figuresNote: string;
  video: { title: string; description: string; comingSoon: string; play: string; connectionNote: string };
  progress: { title: string; paragraphs: string[]; chartTitle: string };
  sportsTitle: string;
  questions: { title: string; entries: Question[] };
  sources: { title: string; entries: Source[] };
}
