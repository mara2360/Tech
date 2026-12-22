// THE PARK under the video: grass, trees and tiny people.
// The people act out whichever accordion step is open.
// jQuery adds the drawing to the page; css/park.css does all the movement.
//
// How it is built: small functions return pieces of SVG as text, and those pieces
// are joined into one drawing 2000 wide and 220 tall. x goes right, y goes down.
// To change what happens in a step, edit its part of "scenes" further down.

$(function () {

  var NAVY = '#072684', INK = '#051c63', TEAL = '#5d9f96', ORANGE = '#fa7305',
      SKY = '#abe2f4', WHITE = '#ffffff', WOOD = '#8a5a3c';
  var SKIN = ['#f3c9a5', '#c98d62', '#8a5637', '#5f3a26'];

  /* ---------- Drawing helpers: each returns a piece of SVG ---------- */

  // Move something to x, y. Feet are at 0, 0 and up is negative.
  function at(x, y, art, scale) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + (scale || 1) + ')">' + art + '</g>';
  }
  function flip(art) { return '<g transform="scale(-1 1)">' + art + '</g>'; }
  function line(d, color, width, name) {
    return '<path class="' + (name || '') + '" d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + width +
      '" stroke-linecap="round" stroke-linejoin="round"/>';
  }
  function box(x, y, w, h, color, r) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (r || 0) + '" fill="' + color + '"/>';
  }
  function dot(x, y, r, color) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + color + '"/>'; }

  // Arm positions, all starting at the shoulder
  var ARMS = {
    down: 'M0 -43L-1 -26', out: 'M0 -43L9 -34L19 -38', phone: 'M0 -43L10 -38L7 -53',
    lap: 'M0 -43L5 -32L14 -30', carry: 'M0 -43L4 -31L15 -31', point: 'M0 -43L20 -50'
  };

  // One tiny person, facing right.
  // options: shirt, pants, skin (0-3), hair, long (hair), sit, walk, arm, wave, extra
  function person(o) {
    var skin = SKIN[o.skin || 0], pants = o.pants || INK, hair = o.hair || '#2b1a12';
    var arm = ARMS[o.arm || 'down'];
    var legs = o.sit
      ? line('M0 -24L13 -23L14 -1', pants, 6.5)
      : line('M0 -25L0 -2', pants, 6.5, 'leg leg-back') + line('M0 -25L0 -2', pants, 6.5, 'leg leg-front');
    return '<g class="person' + (o.walk ? ' is-walking' : '') + '">' +
      (o.walk && !o.arm ? line(ARMS.down, o.shirt, 5, 'arm arm-back') : '') + legs +
      (o.long ? box(-8.5, -62, 9, 19, hair, 4) : '') +
      box(-7.5, -48, 15, 26, o.shirt, 6.5) +
      dot(0.5, -56, 7.5, skin) +
      '<path d="M-7.5 -55a8 8 0 0 1 15 -4q-6 1 -9 -1q-1 4 -6 5z" fill="' + hair + '"/>' +
      (o.extra || '') +
      '<g class="' + (o.wave ? 'gesture' : '') + '">' +
        line(arm, o.shirt, 5, o.walk && !o.arm ? 'arm arm-front' : '') +
        (o.arm === 'phone' ? box(5, -61, 4, 10, INK, 1.5) : '') +
      '</g></g>';
  }

  // Someone walking back and forth between two points
  function stroll(from, to, y, seconds, art) {
    return '<g transform="translate(0 ' + y + ')"><g class="stroll" style="--from:' + from + 'px;--to:' + to + 'px;--time:' + seconds + 's">' + art + '</g></g>';
  }

  // Things in the park
  function oak(size) {
    return '<g transform="scale(' + size + ')">' + line('M0 0V-42M0 -30L-15 -48M0 -32L14 -50', WOOD, 9) +
      '<g class="sway">' + dot(-24, -62, 21, '#4d8a5f') + dot(24, -64, 22, '#4d8a5f') + dot(0, -84, 27, '#5f9d6c') +
      dot(-10, -58, 20, '#5f9d6c') + dot(13, -56, 18, '#569465') + '</g></g>';
  }
  function bench() {
    return line('M-30 -20H30M-30 -31H30', WOOD, 5) + line('M-24 -18V0M24 -18V0', INK, 4);
  }
  function tuft() { return line('M0 0L-5 -10M0 0L0 -13M0 0L5 -10', '#3f7d53', 2.5, 'sway'); }
  function flower(color) { return line('M0 0V-9', '#3f7d53', 2) + dot(0, -11, 3.5, color) + dot(0, -11, 1.3, WHITE); }

  // A speech bubble with a small picture in it. turn 1 and 2 take turns showing
  function bubble(turn, art) {
    return '<g class="bubble bubble-' + turn + '"><path d="M-20 -34h40a6 6 0 0 1 6 6v18a6 6 0 0 1 -6 6h-14l-7 8l-3 -8h-16a6 6 0 0 1 -6 -6v-18a6 6 0 0 1 6 -6z" fill="#fff" stroke="' + NAVY + '" stroke-width="2"/>' + art + '</g>';
  }
  // Small pictures used in the bubbles and above the table
  var house = '<path d="M-10 -18L0 -28L10 -18z" fill="' + ORANGE + '"/>' + box(-7, -18, 14, 9, NAVY);
  var check = line('M-8 -19L-2 -13L9 -25', TEAL, 4);
  var coin = dot(0, 0, 10, ORANGE) + '<text y="4.5" text-anchor="middle" font-size="13" font-weight="800" fill="' + INK + '">$</text>';
  var umbrella = '<path d="M-12 0a12 12 0 0 1 24 0z" fill="' + NAVY + '"/>' + line('M0 0V9q0 4 -4 3', INK, 2.5);
  var card = box(-12, -8, 24, 16, TEAL, 2.5) + box(-12, -4, 24, 4, INK);
  var dog = '<g class="is-walking">' + line('M-7 -8V-1', WOOD, 3, 'leg dog-leg leg-back') + line('M7 -8V-1', WOOD, 3, 'leg dog-leg leg-front') +
    box(-11, -15, 22, 9, WOOD, 4) + dot(12, -17, 5, WOOD) + line('M-11 -13L-16 -19', WOOD, 3) + '</g>';

  /* ---------- Always there: hills, trees, people out for a walk ---------- */

  var backdrop =
    '<path d="M0 176Q80 132 260 128T520 136T1040 130T1560 134Q1860 118 2000 176V220H0z" fill="#b9dccb"/>' +
    at(150, 158, oak(1)) + at(455, 150, oak(0.75)) + at(770, 150, oak(0.8)) + at(848, 142, oak(0.5)) + at(1158, 138, oak(0.55)) + at(1245, 150, oak(0.85)) + at(1500, 152, oak(0.7)) + at(1850, 156, oak(1)) +
    stroll(560, 1420, 158, 46, '<g transform="scale(0.75)">' + person({ shirt: TEAL, skin: 2, walk: true, long: true }) + '</g>') +
    '<path d="M0 169Q300 150 640 168T1240 166T2000 169V220H0z" fill="#7fb98d"/>' +
    stroll(300, 720, 188, 26, person({ shirt: ORANGE, skin: 1, walk: true }) + at(34, 0, dog) + line('M2 -28L44 -14', INK, 1.2)) +
    stroll(1290, 1660, 192, 15, '<g transform="scale(0.72)">' + person({ shirt: NAVY, pants: ORANGE, skin: 0, hair: '#b5652b', walk: true }) + '</g>' + at(24, 0, '<g class="ball">' + dot(0, -5, 5, WHITE) + dot(0, -5, 2, ORANGE) + '</g>')) +
    at(1735, 192, oak(1.15)) + at(1700, 195, person({ shirt: SKY, skin: 3, sit: true, arm: 'lap', extra: box(8, -37, 13, 9, WHITE, 1) })) +
    at(235, 195, oak(1.1)) +
    [330, 520, 690, 815, 1185, 1330, 1450, 1600, 90, 1920].map(function (x, i) { return at(x, 200 + i % 3 * 5, tuft()); }).join('') +
    [400, 590, 765, 1225, 1390, 1560].map(function (x, i) { return at(x, 207 - i % 2 * 6, flower(i % 2 ? ORANGE : WHITE)); }).join('');

  /* ---------- One scene per step, in the middle so phones see them too ---------- */

  var scenes = [
    // Everything closed: a chat on the bench while a child runs past
    at(1000, 190, bench()) + at(985, 190, person({ shirt: NAVY, skin: 0, sit: true, arm: 'lap' })) +
    at(1017, 190, flip(person({ shirt: TEAL, skin: 2, sit: true, arm: 'out', wave: true, long: true }))) +
    stroll(880, 1130, 206, 9, '<g transform="scale(0.7)">' + person({ shirt: ORANGE, pants: NAVY, skin: 2, walk: true }) + '</g>'),

    // Step 1, a short call: one person on a bench, an advisor pacing, both on the phone
    at(915, 190, bench()) + at(912, 190, person({ shirt: ORANGE, skin: 1, sit: true, arm: 'phone', long: true })) +
    at(925, 116, bubble(1, house)) +
    stroll(1035, 1105, 194, 9, person({ shirt: NAVY, skin: 0, walk: true, arm: 'phone' })) +
    at(1070, 118, bubble(2, check)),

    // Step 2, going through everything together: a picnic table covered in papers
    at(945, 192, box(-16, -20, 32, 5, WOOD, 2) + line('M-9 -16V0M9 -16V0', INK, 4) + person({ shirt: NAVY, skin: 0, sit: true, arm: 'out', wave: true })) +
    at(1055, 192, box(-16, -20, 46, 5, WOOD, 2) + line('M-9 -16V0M22 -16V0', INK, 4) +
      at(24, 0, flip(person({ shirt: TEAL, skin: 3, sit: true, arm: 'lap' }))) + flip(person({ shirt: ORANGE, skin: 2, sit: true, arm: 'lap', long: true }))) +
    at(1000, 192, box(-32, -33, 64, 5, WOOD, 2) + line('M-20 -28L-26 0M20 -28L26 0', WOOD, 4) + box(-24, -36, 16, 3, WHITE) + box(-4, -36, 14, 3, SKY) + box(16, -39, 9, 6, ORANGE, 1)) +
    at(962, 108, '<g class="float">' + coin + '</g>') + at(1000, 96, '<g class="float float-2">' + umbrella + '</g>') + at(1040, 108, '<g class="float float-3">' + card + '</g>'),

    // Step 3, a written plan: an advisor points while the parts get ticked off
    at(1000, 192, line('M-20 0L-10 -40M20 0L10 -40', WOOD, 4) + box(-29, -92, 58, 66, NAVY, 3) + box(-25, -88, 50, 58, WHITE, 1) +
      [-78, -61, -44].map(function (y, i) {
        return line('M-3 ' + y + 'H18', '#8b9bb5', 3.5) + line('M-19 ' + y + 'l4 4l7 -8', ORANGE, 3.5, 'tick tick-' + (i + 1));
      }).join('')) +
    at(945, 194, person({ shirt: TEAL, skin: 3, arm: 'point', wave: true })) +
    at(1062, 194, flip(person({ shirt: ORANGE, skin: 0, long: true, hair: '#7a3f1d', arm: 'point' }))) +
    at(1090, 196, flip(person({ shirt: NAVY, skin: 1 }))),

    // Step 4, life changes: moving house, getting married, starting a new job
    stroll(825, 905, 200, 10, person({ shirt: TEAL, skin: 1, walk: true, arm: 'carry', extra: box(9, -48, 23, 20, '#c98f56', 1) + box(18, -48, 5, 20, '#e8c79c') })) +
    at(988, 190, person({ shirt: INK, skin: 2 }) + dot(5, -42, 2, ORANGE)) +
    at(1012, 190, flip(person({ shirt: WHITE, pants: WHITE, skin: 0, hair: '#7a3f1d', long: true,
      extra: '<path d="M-7 -26h14l7 24h-28z" fill="#fff"/><path d="M-4 -64q-14 8 -13 40l8 -6v-30z" fill="#fff" opacity="0.85"/>' }))) +
    at(1000, 106, '<g class="float"><path d="M0 8C-16 -3 -9 -14 0 -6C9 -14 16 -3 0 8z" fill="' + ORANGE + '"/></g>') +
    stroll(1095, 1175, 202, 8, person({ shirt: NAVY, skin: 3, walk: true, extra: box(-9, -26, 15, 11, WOOD, 2) + box(-4, -29, 5, 4, INK, 1) }))
  ];

  // Put it all together and add it to the end of the video section
  var park = $(
    '<div class="park">' +
      '<svg viewBox="0 0 2000 220" aria-hidden="true">' + backdrop +
        scenes.map(function (art, i) { return '<g class="scene" data-step="' + i + '">' + art + '</g>'; }).join('') +
      '</svg>' +
      '<button class="park-pause" type="button" aria-label="Pause the park"><i class="fa-solid fa-pause" aria-hidden="true"></i></button>' +
    '</div>'
  ).appendTo('.media-band');

  /* ---------- Match the scene to the open step ---------- */

  var $accordion = $('.media-band .accordion');

  function showScene() {
    // index() counts from 0, and scene 0 is "nothing open", so add 1. Nothing found gives -1 + 1 = 0
    var step = $accordion.children('.is-active').index() + 1;
    park.find('.scene').removeClass('is-showing').filter('[data-step="' + step + '"]').addClass('is-showing');
  }

  // Foundation has already updated .is-active by the time this runs
  $accordion.on('click keydown', function () { setTimeout(showScene, 0); });
  $accordion.on('down.zf.accordion up.zf.accordion', showScene);
  showScene();

  park.find('.park-pause').on('click', function () {
    var paused = park.toggleClass('is-paused').hasClass('is-paused');
    $(this).attr('aria-label', paused ? 'Play the park' : 'Pause the park')
      .find('i').toggleClass('fa-pause', !paused).toggleClass('fa-play', paused);
  });
});
