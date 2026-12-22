// CUSTOM SECTION: houses that turn toward the mouse, and doors you can go through.
// All the 3D shapes are CSS (see css/custom-section.css). No libraries here.

(function () {
  var section = document.getElementById('custom-section');
  var street = section.querySelector('.cs-street');
  var houses = section.querySelectorAll('.cs-house');
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var busy = false;     // true while walking in or out
  var visit = null;     // the room we are in, and how we got there
  var turnBack = false; // someone asked to leave before they had finished walking in

  // Lets the code below pause: await wait(650) waits 650 milliseconds
  function wait(ms) {
    return new Promise(function (done) { setTimeout(done, still ? 0 : ms); });
  }

  /* ---------- Houses look at the mouse ---------- */

  section.addEventListener('pointermove', function (event) {
    if (event.pointerType !== 'mouse' || busy || visit) return;
    houses.forEach(function (house) {
      var area = house.getBoundingClientRect();
      var away = (event.clientX - (area.left + area.width / 2)) / area.width;
      var turn = Math.max(-1, Math.min(1, away)) * 24;
      // Nearly flat when the mouse is over the house, so the text stays easy to read
      if (Math.abs(away) < 0.5) turn = away * 16;
      house.style.setProperty('--turn', turn.toFixed(1) + 'deg');
    });
  });

  section.addEventListener('pointerleave', function () {
    if (busy || visit) return;
    houses.forEach(function (house) { house.style.removeProperty('--turn'); });
  });

  /* ---------- Stepping inside ---------- */

  // house = the <article> that was clicked, room = the <dialog> behind its door
  async function enter(house, room) {
    if (busy || visit) return;
    busy = true;
    document.dispatchEvent(new Event('room-open'));     // js/town.js pauses while we are inside

    // Stop the page scrolling, without a jump where the scrollbar was
    var scrollbar = window.innerWidth - document.documentElement.clientWidth;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.paddingRight = scrollbar + 'px';

    // 1. Turn the house to face us and swing the door open
    house.style.setProperty('--turn', '0deg');
    house.classList.add('is-open', 'is-entering');
    await wait(650);

    // 2. Measure the doorway, and work out the zoom that makes it fill the window
    var door = house.querySelector('.cs-doorway').getBoundingClientRect();
    var streetBox = street.getBoundingClientRect();
    var w = window.innerWidth, h = window.innerHeight;
    var zoom = Math.max(w / door.width, h / door.height);
    var doorX = door.left + door.width / 2, doorY = door.top + door.height / 2;

    // Where the edges of the doorway end up after the zoom
    var endX = (w - door.width * zoom) / 2, endY = (h - door.height * zoom) / 2;

    room.showModal();
    section.classList.add('cs-zooming');
    street.style.transformOrigin = (doorX - streetBox.left) + 'px ' + (doorY - streetBox.top) + 'px';

    // 3. Three animations with the same timing, so the room stays glued to the doorway
    var walk = { duration: still ? 0 : 1100, easing: 'cubic-bezier(0.6, 0, 0.25, 1)', fill: 'both' };
    var steps = [
      street.animate([
        { transform: 'none' },
        { transform: 'translate(' + (w / 2 - doorX) + 'px, ' + (h / 2 - doorY) + 'px) scale(' + zoom + ')' }
      ], walk),
      room.animate([
        { clipPath: 'inset(' + door.top + 'px ' + (w - door.right) + 'px ' + (h - door.bottom) + 'px ' + door.left + 'px)' },
        { clipPath: 'inset(' + endY + 'px ' + endX + 'px ' + endY + 'px ' + endX + 'px)' }
      ], walk),
      room.querySelector('.cs-glow').animate([
        { opacity: 1 }, { opacity: 0.75, offset: 0.35 }, { opacity: 0 }
      ], walk)
    ];

    // 4. The pop-up swings in once we are through the door
    var popup = room.querySelector('.cs-popup').animate([
      { opacity: 0, translate: '0 2rem', rotate: 'x -35deg' },
      { opacity: 1, translate: '0 0', rotate: 'x 0deg' }
    ], { duration: still ? 0 : 450, delay: still ? 0 : 850, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)', fill: 'both' });

    visit = { house: house, room: room, steps: steps, popup: popup };
    await popup.finished;
    busy = false;
    if (turnBack) leave();
  }

  /* ---------- Going back out: play it all backward ---------- */

  async function leave() {
    if (busy) { turnBack = true; return; }
    if (!visit) return;
    busy = true;
    var v = visit;

    v.popup.effect.updateTiming({ delay: 0 });
    v.popup.reverse();
    await wait(200);
    v.steps.forEach(function (step) { step.reverse(); });
    await Promise.all(v.steps.map(function (step) { return step.finished; }));

    v.room.close();                       // also returns focus to the door
    v.popup.cancel();
    v.steps.forEach(function (step) { step.cancel(); });
    street.style.transformOrigin = '';
    section.classList.remove('cs-zooming');
    v.house.classList.remove('is-open', 'is-entering');
    v.house.style.removeProperty('--turn');
    document.documentElement.style.overflow = '';
    document.body.style.paddingRight = '';
    visit = null;
    busy = false;
    turnBack = false;
    document.dispatchEvent(new Event('room-closed'));
  }

  /* ---------- Clicks ---------- */

  houses.forEach(function (house) {
    var door = house.querySelector('.cs-door');

    // Listen on the whole doorway: the door itself swings aside on hover
    door.parentElement.addEventListener('click', function (event) {
      event.stopPropagation();            // don't also toggle the lights
      enter(house, document.getElementById(door.dataset.room));
    });

    // Anywhere else on the house just turns its lights on or off
    house.addEventListener('click', function () {
      if (busy || String(window.getSelection())) return;
      house.classList.toggle('is-open');
    });
  });

  section.querySelectorAll('.cs-room').forEach(function (room) {
    room.querySelector('.cs-leave').addEventListener('click', leave);

    // Escape closes a <dialog> at once, so catch it and walk out instead
    room.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') { event.preventDefault(); leave(); }
    });
    room.addEventListener('cancel', function (event) { event.preventDefault(); leave(); });

    // A click on the room itself, outside the pop-up, also leaves
    room.addEventListener('click', function (event) {
      if (!event.target.closest('.cs-popup')) leave();
    });

    // Look around the room with the mouse
    room.addEventListener('pointermove', function (event) {
      if (event.pointerType !== 'mouse' || still) return;
      room.style.setProperty('--look-x', ((event.clientX / window.innerWidth - 0.5) * 7).toFixed(2) + 'deg');
      room.style.setProperty('--look-y', ((0.5 - event.clientY / window.innerHeight) * 4).toFixed(2) + 'deg');
    });
  });
})();
