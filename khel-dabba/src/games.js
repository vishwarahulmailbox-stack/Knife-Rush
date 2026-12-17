// The list on the home screen. Add a game here and it appears in the app.
import { teer } from './g-teer.js';
import { nishana } from './g-nishana.js';
import { gulel } from './g-gulel.js';
import { chakri } from './g-chakri.js';
import { bubble } from './g-bubble.js';
import { tower } from './g-tower.js';
import { jodi, ginti, rang } from './g-mind.js';

const AIM = 'Nishana lagao', MIND = 'Dimaag lagao', TIME = 'Haath ki safai';
export const GAMES = [
  { id: 'teer', name: 'Teer Kamaan', sub: 'Bow and arrow', group: AIM, tint: '#2f7d46', mode: '3d', make: teer, stars: [40, 70, 110], how: 'Drag to aim, let go to shoot. Watch the wind!' },
  { id: 'nishana', name: 'Nishana', sub: 'Shooting stall', group: AIM, tint: '#b32a3a', mode: '3d', make: nishana, stars: [400, 900, 1500], how: 'Tap targets to shoot. Never hit a bomb!' },
  { id: 'gulel', name: 'Gulel', sub: 'Slingshot', group: AIM, tint: '#a8501f', mode: '3d', make: gulel, stars: [100, 300, 600], how: 'Pull down, aim, let go. Break every matka!' },
  { id: 'bubble', name: 'Bubble Pop', sub: 'Aim and match 3', group: AIM, tint: '#5a3aa8', mode: '2d', make: bubble, stars: [800, 2000, 4000], how: 'Drag to aim, let go to shoot. Match 3 colours' },
  { id: 'jodi', name: 'Jodi', sub: 'Memory pairs', group: MIND, tint: '#116f6b', mode: 'dom', make: jodi, stars: [120, 350, 650], how: 'Remember the cards, then find the pairs' },
  { id: 'ginti', name: 'Ginti Rush', sub: 'Quick maths', group: MIND, tint: '#2f5d50', mode: 'dom', quiet: true, make: ginti, stars: [120, 300, 550], how: 'Tap the right answer before time runs out' },
  { id: 'rang', name: 'Rang Dhoka', sub: 'Colour trap', group: MIND, tint: '#8a2f86', mode: 'dom', quiet: true, make: rang, stars: [150, 350, 650], how: 'Read the rule, then tap fast' },
  { id: 'knife', name: 'Knife Rush', sub: '10 levels + Endless', group: TIME, tint: '#b5521a', page: 'knife.html' },
  { id: 'chakri', name: 'Chakri', sub: 'Knife throw', group: TIME, tint: '#34508f', mode: '3d', make: chakri, stars: [120, 350, 700], how: 'Tap to throw. Do not hit another knife!' },
  { id: 'tower', name: 'Mithai Tower', sub: 'Stack it high', group: TIME, tint: '#b23a5c', mode: '3d', make: tower, stars: [10, 25, 45], how: 'Tap to drop the slab right on top' },
];
