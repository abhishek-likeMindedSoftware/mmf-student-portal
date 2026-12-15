import type { LookupsDto } from '@shared';

export const lookups: LookupsDto = {
  // Option lists follow the client's questionnaire workbook (sheet Lookups). The workbook marks them as sample values for DHE to refine.
  priorities: [
    { code: 'Cost', label: 'Lowest cost' },
    { code: 'DistanceFromHome', label: 'Close to home' },
    { code: 'Housing', label: 'Living on campus' },
    { code: 'ProgramFit', label: 'Specific program' },
    { code: 'Size', label: 'Small classes' },
    { code: 'Transfer', label: 'Transfer path to a four-year degree' },
    { code: 'Career', label: 'Career outcomes' },
  ],
  interestAreas: [
    { code: 'Health', label: 'Health' },
    { code: 'Business', label: 'Business' },
    { code: 'Education', label: 'Education' },
    { code: 'Engineering', label: 'Engineering and technology' },
    { code: 'Arts', label: 'Arts and humanities' },
    { code: 'Sciences', label: 'Sciences' },
    { code: 'SocialSciences', label: 'Social sciences' },
    { code: 'Trades', label: 'Trades' },
    { code: 'Undecided', label: 'Undecided' },
  ],
  regions: [
    { code: 'Boston', label: 'Boston area' },
    { code: 'Northeast', label: 'Northeast' },
    { code: 'Southeast', label: 'Southeast' },
    { code: 'Central', label: 'Central' },
    { code: 'PioneerValley', label: 'Pioneer Valley' },
    { code: 'Berkshires', label: 'Berkshires' },
    { code: 'CapeIslands', label: 'Cape and Islands' },
  ],
  languages: [
    { code: 'en', label: 'English' },
    { code: 'es', label: 'Español' },
    { code: 'zh', label: '中文' },
    { code: 'ar', label: 'العربية' },
    { code: 'ru', label: 'Русский' },
  ],
  relationships: [
    { code: 'MOTHER', label: 'Mother' },
    { code: 'FATHER', label: 'Father' },
    { code: 'GUARDIAN', label: 'Legal guardian' },
    { code: 'GRANDPARENT', label: 'Grandparent' },
    { code: 'RELATIVE', label: 'Other relative' },
    { code: 'OTHER', label: 'Other' },
  ],
  withdrawReasons: [
    { code: 'Cost', label: 'Cost' },
    { code: 'Location', label: 'Location' },
    { code: 'Program', label: 'Program' },
    { code: 'Housing', label: 'Housing' },
    { code: 'Family', label: 'Family reasons' },
    { code: 'Other', label: 'Other' },
  ],
  correctionReasons: [
    { code: 'NameChange', label: 'My name changed' },
    { code: 'Typo', label: 'There is a spelling mistake' },
    { code: 'Moved', label: 'I moved' },
    { code: 'Other', label: 'Another reason' },
  ],
};
