import type { TranslationDict } from '../es';

export const settings: TranslationDict['settings'] = {
  title: 'Settings',
  profile: {
    title: 'Profile',
    name: 'Name',
    namePlaceholder: 'Your name',
    weight: 'Weight (kg)',
    height: 'Height (cm)',
    age: 'Age',
  },
  goals: {
    title: 'Nutrition goals',
    trainingDay: 'Training day',
    restDay: 'Rest day',
    kcal: 'Calories (kcal)',
    protein: 'Protein (g)',
  },
  reminders: {
    title: 'Reminders',
    creatine: 'Creatine reminder (3–5 g)',
  },
  save: 'Save changes',
  saved: 'Saved',
  language: {
    title: 'Language',
    spanish: 'Español',
    english: 'English',
  },
  backup: {
    title: 'Backup',
    usedKB: '{{kb}} KB used',
    description: 'All data is local. Export to JSON periodically.',
    download: 'Download JSON backup',
    import: 'Import from JSON',
    confirmImport: 'This will replace all your local data. Continue?',
    importSuccess: 'Imported successfully. The page will reload.',
    invalidFile: 'Invalid file:',
  },
  danger: {
    title: 'Danger zone',
    clearAll: 'Delete all data',
    confirm1: 'This will DELETE all your local data. Are you sure?',
    confirm2: 'Last chance. Confirm total deletion?',
  },
  footer: {
    activeModules: 'Active modules: Training · Nutrition · Body · Dashboard',
  },
};
