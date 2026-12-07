import type { AnyTemplate } from '../types';
import { favourites } from './favourites';
import { heatmap } from './heatmap';
import { heatmapReveal } from './heatmapReveal';
import { picks } from './picks';
import { trending } from './trending';

/** Every template the studio offers, in the order shown on `/studio`. */
export const TEMPLATES: AnyTemplate[] = [
  favourites,
  trending,
  heatmap,
  heatmapReveal,
  picks,
];

export function getTemplate(id: unknown): AnyTemplate | undefined {
  return TEMPLATES.find((template) => template.id === id);
}
