'use strict';

/** PRD §6.1 issue category taxonomy */
const CATEGORY_TAXONOMY = {
  'Road Damage': [
    'Pothole',
    'Surface Crack',
    'Collapsed Surface',
    'Broken Footpath',
  ],
  'Traffic Infrastructure': [
    'Broken Signal',
    'Missing Sign',
    'Non-functional Street Light',
    'Broken Divider',
  ],
  'Sanitation & Waste': [
    'Overflowing Garbage',
    'Illegal Dumping',
    'Blocked Drain',
    'Open Defecation',
  ],
  'Parks & Public Spaces': [
    'Broken Equipment',
    'Waterlogging',
    'Encroachment',
    'Damaged Bench',
  ],
  'Water & Utilities': [
    'Leaking Pipe',
    'Power Outage',
    'Broken Water Tank',
  ],
  Other: [],
};

const REPORT_STATUSES = [
  'PENDING',
  'IN_REVIEW',
  'IN_PROGRESS',
  'RESOLVED',
  'REJECTED',
];

const isValidCategory = (category, subcategory) => {
  if (!CATEGORY_TAXONOMY[category]) return false;
  const subs = CATEGORY_TAXONOMY[category];
  if (subs.length === 0) {
    return category === 'Other';
  }
  if (!subcategory) return false;
  return subs.includes(subcategory);
};

module.exports = {
  CATEGORY_TAXONOMY,
  REPORT_STATUSES,
  isValidCategory,
};
