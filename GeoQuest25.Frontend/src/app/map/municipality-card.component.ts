import { Component, computed, inject, input, output } from '@angular/core';
import { cantonNames } from '../shared/cantons';
import { IconComponent } from '../shared/icon.component';
import { LanguageService } from '../shared/language';
import { mostFrequentFirst } from '../shared/sports';
import { isVisited, Municipality } from './municipality';

@Component({
  selector: 'app-municipality-card',
  imports: [IconComponent],
  templateUrl: './municipality-card.component.html',
})
export class MunicipalityCardComponent {
  readonly municipality = input.required<Municipality>();
  readonly closed = output<void>();

  protected readonly language = inject(LanguageService);
  protected readonly texts = this.language.texts;

  protected readonly location = computed(() => {
    const { canton, country } = this.municipality();
    const texts = this.texts().municipality;
    return canton ? texts.canton(cantonNames[canton][this.language.language()]) : texts.countries[country];
  });
  protected readonly explanation = computed(() => {
    const { owners } = this.municipality();
    const texts = this.texts().municipality;
    return owners && (owners.length > 0 ? texts.sharedTerritory(owners) : texts.withoutMunicipality);
  });
  protected readonly visits = computed(() => {
    const municipality = this.municipality();
    return isVisited(municipality) ? municipality : undefined;
  });
  protected readonly isPlanned = computed(() => {
    const municipality = this.municipality();
    return !isVisited(municipality) && municipality.planned === true;
  });
  protected readonly activities = computed(() => mostFrequentFirst(this.visits()?.activities ?? {}));
}
