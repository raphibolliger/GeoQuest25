import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { statistics } from '../map-data';
import { IconComponent } from '../shared/icon.component';
import { Language, LanguageService } from '../shared/language';
import { LanguageSwitchComponent } from '../shared/language-switch.component';
import { mostFrequentFirst } from '../shared/sports';
import { PhotoShowComponent } from './photo-show.component';
import { ProjectTexts } from './project-texts';
import { germanProjectTexts } from './project-texts.de';
import { englishProjectTexts } from './project-texts.en';
import { VideoComponent } from './video.component';

const youTubeId: string | undefined = undefined;

const projectTexts: Record<Language, ProjectTexts> = { de: germanProjectTexts, en: englishProjectTexts };

@Component({
  selector: 'app-project-page',
  imports: [RouterLink, IconComponent, LanguageSwitchComponent, PhotoShowComponent, VideoComponent],
  templateUrl: './project-page.component.html',
})
export class ProjectPageComponent {
  protected readonly youTubeId = youTubeId;
  protected readonly sports = mostFrequentFirst(statistics.activitiesBySport);

  protected readonly language = inject(LanguageService);
  protected readonly texts = computed(() => projectTexts[this.language.language()]);
  protected readonly figures = computed(() => {
    const { figures } = this.texts();
    return [
      { value: statistics.visitedAreas, label: figures.municipalities },
      { value: statistics.kilometers, label: figures.kilometers },
      { value: statistics.climbMeters, label: figures.climbMeters },
      { value: statistics.activities, label: figures.activities },
      { value: statistics.days, label: figures.days },
      { value: statistics.movingHours, label: figures.hours },
    ];
  });
}
