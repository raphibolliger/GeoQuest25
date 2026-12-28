import { LayerSpecification, Map, SymbolLayerSpecification } from 'mapbox-gl';
import { Language } from '../shared/language';

type TextField = NonNullable<SymbolLayerSpecification['layout']>['text-field'];

const styleLanguageProperty = '"name_en"';

export function applyLabelLanguage(map: Map, loadedLayers: LayerSpecification[], language: Language): void {
  for (const layer of loadedLayers) {
    const textField = layer.type === 'symbol' ? layer.layout?.['text-field'] : undefined;
    if (textField) {
      map.setLayoutProperty(layer.id, 'text-field', inLanguage(textField, language));
    }
  }
}

export function inLanguage(textField: TextField, language: Language): TextField {
  return JSON.parse(JSON.stringify(textField).replaceAll(styleLanguageProperty, `"name_${language}"`));
}
