'use strict';

const BADGES = {
  FIRST_REPORTER: {
    id: 'FIRST_REPORTER',
    name: 'First Reporter',
    description: 'Submit your first civic report',
  },
  ISSUE_HUNTER: {
    id: 'ISSUE_HUNTER',
    name: 'Issue Hunter',
    description: 'Submit 10 civic reports',
  },
  CITY_GUARDIAN: {
    id: 'CITY_GUARDIAN',
    name: 'City Guardian',
    description: '50 of your reports have been resolved',
  },
  COMMUNITY_CHAMPION: {
    id: 'COMMUNITY_CHAMPION',
    name: 'Community Champion',
    description: 'Complete 5 volunteer tasks',
  },
  CIVIC_HERO: {
    id: 'CIVIC_HERO',
    name: 'Civic Hero',
    description: 'Rank #1 on the monthly leaderboard',
  },
  STREAK_MASTER: {
    id: 'STREAK_MASTER',
    name: 'Streak Master',
    description: 'Maintain a 30-day activity streak',
  },
};

const BADGE_IDS = Object.keys(BADGES);

module.exports = { BADGES, BADGE_IDS };
