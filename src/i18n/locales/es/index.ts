import { common } from './common';
import { nav } from './nav';
import { training } from './training';
import { nutrition } from './nutrition';
import { body } from './body';
import { dashboard } from './dashboard';
import { settings } from './settings';

export const es = { common, nav, training, nutrition, body, dashboard, settings };
export type TranslationDict = typeof es;
