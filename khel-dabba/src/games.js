// The list on the home screen. Add a game here and it appears in the app.
import { teer } from './g-teer.js';
import { nishana } from './g-nishana.js';
import { gulel } from './g-gulel.js';
import { chakri } from './g-chakri.js';
import { bubble } from './g-bubble.js';
import { tower } from './g-tower.js';
import { gaadi } from './g-gaadi.js';
import { xo, xoDuo } from './g-xo.js';
import { jodi, ginti, rang } from './g-mind.js';

const AIM = 'Nishana lagao', MIND = 'Dimaag lagao', TIME = 'Haath ki safai';
export const GAMES = [
  { id: 'teer', name: 'Teer Kamaan', sub: 'Bow and arrow', group: AIM, tint: '#2f7d46', mode: '3d', make: teer, how: 'Drag to aim, let go to shoot. Watch the wind!', tip: 'Land closer to the middle for more stars' },
  { id: 'nishana', name: 'Nishana', sub: 'Shooting stall', group: AIM, tint: '#b32a3a', mode: '3d', make: nishana, how: 'Tap targets to shoot. Never hit a bomb!', tip: 'Finish with more time left for more stars' },
  { id: 'gulel', name: 'Gulel', sub: 'Slingshot', group: AIM, tint: '#a8501f', mode: '3d', make: gulel, how: 'Pull down, aim, let go. Break every matka!', tip: 'Save stones for more stars' },
  { id: 'bubble', name: 'Bubble Pop', sub: 'Aim and match 3', group: AIM, tint: '#5a3aa8', mode: '2d', make: bubble, how: 'Drag to aim, let go to shoot. Match 3 colours', tip: 'Save shots for more stars' },
  { id: 'jodi', name: 'Jodi', sub: 'Memory pairs', group: MIND, tint: '#116f6b', mode: 'dom', make: jodi, how: 'Remember the cards, then find the pairs', tip: 'Be quicker for more stars' },
  { id: 'ginti', name: 'Ginti Rush', sub: 'Quick maths', group: MIND, tint: '#2f5d50', mode: 'dom', quiet: true, make: ginti, how: 'Tap the right answer before time runs out', tip: 'Keep all hearts for 3 stars' },
  { id: 'rang', name: 'Rang Dhoka', sub: 'Colour trap', group: MIND, tint: '#8a2f86', mode: 'dom', quiet: true, make: rang, how: 'Read the rule, then tap fast', tip: 'Keep all hearts for 3 stars' },
  { id: 'xo', name: 'Zero Kaata', sub: 'XO, 1 or 2 players', group: MIND, tint: '#2f5aa8', mode: 'dom', quiet: true, make: xo, duo: xoDuo, how: 'Make a line before the computer does', tip: 'Keep all hearts for 3 stars' },
  { id: 'gaadi', name: 'Gaadi Race', sub: 'Car racing', group: TIME, tint: '#2a2f45', mode: '3d', make: gaadi, how: 'Slide left and right to steer. Dodge the traffic!', tip: 'Finish 1st for 3 stars' },
  { id: 'knife', name: 'Knife Rush', sub: 'Chop the veggies', group: TIME, tint: '#b5521a', page: 'knife.html' },
  { id: 'chakri', name: 'Chakri', sub: 'Knife throw', group: TIME, tint: '#34508f', mode: '3d', make: chakri, how: 'Tap to throw. Do not hit another knife!', tip: 'Keep all hearts for 3 stars' },
  { id: 'tower', name: 'Mithai Tower', sub: 'Stack it high', group: TIME, tint: '#b23a5c', mode: '3d', make: tower, how: 'Tap to drop the slab right on top', tip: 'Keep the top slab wide for more stars' },
];
