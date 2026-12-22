// 3D TOWN FOR THE SLIDER (three.js)
// One round island with three neighborhoods: homes, school and beach.
// Changing the slide turns the island a third of the way round.
// If WebGL is missing, this file stops early and the slider images show instead.
//
// Words used by three.js:
//   geometry = a shape          material = its color and how light hits it
//   mesh     = shape + material  group    = several meshes that move together
//   scene    = everything to draw, camera = where we look from, renderer = draws it
//
// Directions: x is left/right, y is up, z is toward us.

// Wrapping it all in a function keeps these names out of the other files
(function () {
  var $hero = $('.hero');
  var stage = document.getElementById('town');
  var renderer;

  // This fails on browsers that cannot draw 3D, and then we leave the slider as it was
  try {
    renderer = new THREE.WebGLRenderer({ canvas: stage, antialias: true, alpha: true });
  } catch (error) {
    return;
  }

  $hero.addClass('hero-3d');

  var THIRD = Math.PI * 2 / 3;   // a third of a full circle: one neighborhood
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Colors ----------
     Change a color here to repaint everything that uses it. */

  function paint(color) { return new THREE.MeshLambertMaterial({ color: color }); }

  // Flat-sided version, so the leaves look chunky
  function facets(color) { return new THREE.MeshLambertMaterial({ color: color, flatShading: true }); }

  var ink = paint('#051c63'), teal = paint('#5d9f96'), navy = paint('#072684'),
      pale = paint('#e6edfb'), orange = paint('#fa7305'),
      white = paint('#ffffff'), grass = paint('#a7cfc3'), leaf = facets('#4d8a5f'),
      sand = paint('#f8f3e2'), water = paint('#73c8e4'), road = paint('#5a6785'),
      plaza = paint('#e4e9f2'), soil = paint('#061e6a'), brown = paint('#7a5a48');

  // Every roof shares this one, so changing it repaints them all
  var roof = paint('#1a1a1a');

  var leafLight = facets('#5f9d6c');

  var glassOff = paint('#4a6f8f');
  var glassOffOrange = paint('#c25200');   // softer on the orange house
  var glassOn = new THREE.MeshBasicMaterial({ color: '#ffd766' });   // ignores shadows, so it glows

  /* ---------- Scene, camera, lights ---------- */

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(26, 1, 1, 200);
  var town = new THREE.Group();
  scene.add(town);

  renderer.shadowMap.enabled = true;

  // Soft light from everywhere, plus one bright sun that casts shadows
  var skyLight = new THREE.HemisphereLight('#ffffff', '#c3d0e6', 2.1);
  var sunLight = new THREE.DirectionalLight('#fff3da', 2.3);
  sunLight.position.set(-9, 15, 11);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.normalBias = 0.05;
  sunLight.shadow.camera.left = sunLight.shadow.camera.bottom = -12;
  sunLight.shadow.camera.right = sunLight.shadow.camera.top = 12;
  scene.add(skyLight, sunLight);

  /* ---------- Building blocks ---------- */

  // Makes a mesh, puts it in place and adds it to a group
  function add(parent, geometry, material, x, y, z) {
    var mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // A box that stands on y instead of being centered on it
  function box(parent, material, w, h, d, x, y, z) {
    return add(parent, new THREE.BoxGeometry(w, h, d), material, x, y + h / 2, z);
  }

  // A triangle stretched backward into a roof. w, h, d = width, height, depth
  function gableRoof(parent, w, h, d, y) {
    var shape = new THREE.Shape();
    shape.moveTo(-w / 2, 0);
    shape.lineTo(w / 2, 0);
    shape.lineTo(0, h);
    var geometry = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false });
    return add(parent, geometry, roof, 0, y, -d / 2);
  }

  var panes = [];       // every window in the town
  var buildings = [];   // everything that can be clicked

  // Adds a grid of windows to one side of a building. turn = 0 front, 1 right, 2 back, 3 left
  function windows(building, turn, distance, cols, rows, size, gapX, gapY, bottom) {
    var dark = building.userData.glass || glassOff;
    var side = new THREE.Group();
    side.rotation.y = turn * Math.PI / 2;
    building.add(side);
    for (var c = 0; c < cols; c++) {
      for (var r = 0; r < rows; r++) {
        var pane = box(side, dark, size, size * 1.15, 0.06,
          (c - (cols - 1) / 2) * gapX, bottom + r * gapY, distance);
        pane.castShadow = false;
        pane.userData.lit = false;
        pane.userData.dark = dark;
        building.userData.panes.push(pane);
        panes.push(pane);
      }
    }
  }

  // An empty building that remembers its own windows, so a click can light them
  function building(parent) {
    var group = new THREE.Group();
    group.userData.panes = [];
    parent.add(group);
    buildings.push(group);
    return group;
  }

  // Puts something on the island: radius from the middle, angle around it
  function place(object, radius, angle) {
    object.position.set(Math.sin(angle) * radius, 0, Math.cos(angle) * radius);
    object.rotation.y = angle;   // face outward
    return object;
  }

  // An oak: short thick trunk, two branches and a wide crown made of overlapping blobs
  var crown = [        // x, y, z, radius
    [0, 1.15, 0, 0.52], [-0.42, 0.98, 0.08, 0.38], [0.43, 1, 0.02, 0.4],
    [0.05, 0.98, 0.4, 0.38], [-0.05, 1, -0.4, 0.38], [-0.2, 1.45, 0.05, 0.36], [0.24, 1.42, -0.05, 0.34]
  ];

  function tree(radius, angle, size) {
    var group = new THREE.Group();
    add(group, new THREE.CylinderGeometry(0.1, 0.17, 0.8, 8), brown, 0, 0.4, 0);
    [-1, 1].forEach(function (way) {
      var branch = add(group, new THREE.CylinderGeometry(0.045, 0.07, 0.5, 6), brown, way * 0.17, 0.72, 0);
      branch.rotation.z = way * -0.75;
    });
    crown.forEach(function (blob, n) {
      add(group, new THREE.IcosahedronGeometry(blob[3], 1), n % 3 ? leaf : leafLight, blob[0], blob[1], blob[2]);
    });
    group.scale.setScalar(size);
    town.add(place(group, radius, angle));
    group.rotation.y = angle * 5;      // so no two look the same
  }

  /* ---------- Ground ---------- */

  function wedge(material, inner, outer, start, sweep, y) {
    var mesh = add(town, new THREE.RingGeometry(inner, outer, 64, 1, start, sweep), material, 0, y, 0);
    mesh.rotation.x = -Math.PI / 2;
    mesh.castShadow = false;
  }

  add(town, new THREE.CylinderGeometry(9, 8.2, 1, 192), soil, 0, -0.55, 0);
  // Ring angles start on the +x axis, so -90 degrees faces the camera
  function sector(material, inner, outer, index, y) {
    wedge(material, inner, outer, -Math.PI / 2 + index * THIRD - THIRD / 2, THIRD, y);
  }
  sector(grass, 0, 9, 0, 0);
  sector(plaza, 0, 9, 1, 0);
  sector(sand, 0, 9, 2, 0);
  sector(water, 6.9, 9, 2, 0.02);
  wedge(road, 2.75, 3.65, 0, Math.PI * 2, 0.03);

  /* ---------- Middle of town: the Larkfield office ---------- */

  var office = building(town);
  box(office, navy, 2.5, 5, 2.5, 0, 0, 0);
  box(office, roof, 2.7, 0.2, 2.7, 0, 5, 0);
  box(office, pale, 1.1, 0.6, 1.1, 0, 5.2, 0);
  for (var side = 0; side < 4; side++) windows(office, side, 1.26, 4, 6, 0.32, 0.55, 0.72, 0.65);

  /* ---------- Neighborhood 1: homes ---------- */

  // angle = where it stands on the island, then colors, width and height
  function house(angle, wall, door, w, h) {
    var home = place(building(town), 6.1, angle);
    if (wall === orange) home.userData.glass = glassOffOrange;
    box(home, wall, w, h, 1.7, 0, 0, 0);
    gableRoof(home, w + 0.25, 0.95, 1.95, h);
    box(home, door, 0.36, 0.72, 0.08, 0, 0, 0.86);
    windows(home, 0, 0.86, 2, h > 2 ? 2 : 1, 0.36, w * 0.5, 0.75, 0.95);
    windows(home, 1, w / 2 + 0.01, 2, h > 2 ? 2 : 1, 0.34, 0.75, 0.75, 0.95);
    windows(home, 3, w / 2 + 0.01, 2, h > 2 ? 2 : 1, 0.34, 0.75, 0.75, 0.95);
  }

  house(-0.66, white, navy, 1.6, 1.7);
  house(-0.23, navy, orange, 1.6, 2.5);
  house(0.21, orange, navy, 1.7, 1.7);
  house(0.65, teal, orange, 1.6, 2.5);
  tree(7.7, -0.45, 0.9); tree(7.9, -0.02, 0.75); tree(7.7, 0.43, 1); tree(4.6, 0, 0.9); tree(8, 0.85, 0.8);

  /* ---------- Neighborhood 2: school ---------- */

  var school = place(building(town), 5.7, THIRD);
  box(school, white, 5.4, 1.9, 1.7, 0, 0, 0);
  box(school, navy, 1.7, 2.5, 2.1, 0, 0, 0);
  gableRoof(school, 1.95, 0.8, 2.35, 2.5);
  box(school, ink, 0.7, 0.9, 0.08, 0, 0, 1.06);
  box(school, ink, 0.06, 1.4, 0.06, 0, 3.2, 0);
  box(school, orange, 0.7, 0.4, 0.04, 0.38, 4.15, 0);
  windows(school, 0, 1.06, 2, 1, 0.36, 0.8, 1, 1.5);
  [-1.78, 1.78].forEach(function (x) {
    var before = school.children.length;
    windows(school, 0, 0.86, 3, 2, 0.34, 0.56, 0.78, 0.35);
    school.children[before].position.x = x;
  });
  tree(7.7, THIRD - 0.6, 0.9); tree(7.9, THIRD - 0.42, 0.7); tree(7.7, THIRD + 0.55, 1); tree(5.6, THIRD + 0.82, 0.9);

  /* ---------- Neighborhood 3: beach ---------- */

  var beach = place(new THREE.Group(), 5.6, 2 * THIRD);
  town.add(beach);
  add(beach, new THREE.CylinderGeometry(0.05, 0.05, 2.4, 8), ink, 0, 1.2, 0);
  for (var i = 0; i < 8; i++) {
    add(beach, new THREE.ConeGeometry(1.5, 0.7, 4, 1, false, i * Math.PI / 4, Math.PI / 4), i % 2 ? white : orange, 0, 2.4, 0);
  }
  [-0.75, 0.75].forEach(function (x) {
    var chair = new THREE.Group();
    box(chair, navy, 0.6, 0.08, 0.8, 0, 0.3, 0.2);
    var back = box(chair, navy, 0.6, 0.08, 0.8, 0, 0.55, -0.42);
    back.rotation.x = 0.95;
    [-0.25, 0.25].forEach(function (leg) { box(chair, ink, 0.06, 0.3, 0.7, leg, 0, 0.15); });
    chair.position.set(x, 0, 0.35);
    beach.add(chair);
  });

  var hut = place(building(town), 5.4, 2 * THIRD - 0.62);
  box(hut, white, 1.5, 1.5, 1.4, 0, 0, 0);
  gableRoof(hut, 1.8, 0.8, 1.7, 1.5);
  box(hut, navy, 0.36, 0.75, 0.08, 0, 0, 0.71);
  windows(hut, 1, 0.76, 2, 1, 0.34, 0.65, 1, 0.7);
  windows(hut, 0, 0.71, 2, 1, 0.26, 0.95, 1, 0.75);

  var boat = place(new THREE.Group(), 7.9, 2 * THIRD + 0.42);
  var hull = add(boat, new THREE.CylinderGeometry(0.75, 0.45, 0.4, 4, 1), white, 0, 0.22, 0);
  hull.scale.z = 0.55;
  box(boat, ink, 0.05, 2.3, 0.05, 0, 0.4, 0);
  var sail = new THREE.Shape();
  sail.moveTo(0.08, 0); sail.lineTo(0.95, 0); sail.lineTo(0.08, 1.9);
  var sailMaterial = new THREE.MeshLambertMaterial({ color: '#ffffff', side: THREE.DoubleSide });
  add(boat, new THREE.ShapeGeometry(sail), sailMaterial, 0, 0.65, 0);
  town.add(boat);

  /* ---------- The bus that drives the ring road ---------- */

  var busTrack = new THREE.Group();
  var bus = new THREE.Group();
  box(bus, orange, 1.3, 0.55, 0.55, 0, 0.16, 0);
  box(bus, ink, 1.32, 0.2, 0.57, 0, 0.42, 0);
  [-0.4, 0.4].forEach(function (x) {
    var wheel = add(bus, new THREE.CylinderGeometry(0.15, 0.15, 0.62, 14), ink, x, 0.16, 0);
    wheel.rotation.x = Math.PI / 2;
  });
  bus.position.z = 3.2;
  busTrack.add(bus);
  town.add(busTrack);

  /* ---------- Sun and moon ---------- */

  var sunBall = new THREE.Mesh(new THREE.SphereGeometry(1.2, 32, 24), new THREE.MeshBasicMaterial({ color: '#fa7305' }));
  var moonBall = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), new THREE.MeshBasicMaterial({ color: '#fff1c9' }));
  scene.add(sunBall, moonBall);

  /* ---------- Window lights ---------- */

  function setPane(pane, on) {
    pane.userData.lit = on;
    pane.material = on ? glassOn : pane.userData.dark;
  }

  // Lights every window, or turns them all off if they are already on
  function lightBuilding(group) {
    var list = group.userData.panes;
    var turnOn = list.some(function (pane) { return !pane.userData.lit; });
    list.forEach(function (pane, n) {
      setTimeout(function () { setPane(pane, turnOn); draw(); }, still ? 0 : n * 25);
    });
  }

  panes.forEach(function (pane) { setPane(pane, Math.random() < 0.2); });

  /* ---------- Turning the island ---------- */

  var angle = 0.7;    // where the island is (starts off-center, then swings in)
  var target = 0;     // where it is heading
  var current = 0;    // active slide
  if (still) angle = 0;

  // Turn the island so neighborhood 0, 1 or 2 faces us
  function goTo(index) {
    current = index;
    var base = -index * THIRD;
    // Add whole turns so the island always takes the short way round
    target = base + Math.round((angle - base) / (Math.PI * 2)) * Math.PI * 2;
    $hero.attr('data-scene', index);
    draw();
  }

  // Foundation's Orbit fires this whenever the slide changes
  $hero.on('slidechange.zf.orbit', function (event, $slide) { goTo($slide.index()); });
  goTo(0);

  /* Dragging turns the island; a click without moving lights a building */
  var drag = null;
  var ray = new THREE.Raycaster();

  // Shoots an invisible line from the camera through the mouse to see what it hits
  function buildingAt(event) {
    var area = stage.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(
      (event.clientX - area.left) / area.width * 2 - 1,
      1 - (event.clientY - area.top) / area.height * 2), camera);
    var hit = ray.intersectObject(town, true)[0];
    var object = hit && hit.object;
    while (object && buildings.indexOf(object) < 0) object = object.parent;
    return object || null;
  }

  stage.addEventListener('pointerdown', function (event) {
    drag = { x: event.clientX, start: event.clientX, moved: false };
    stage.setPointerCapture(event.pointerId);
  });

  stage.addEventListener('pointermove', function (event) {
    if (!drag) {
      stage.style.cursor = buildingAt(event) ? 'pointer' : 'grab';
      return;
    }
    if (Math.abs(event.clientX - drag.start) > 6) drag.moved = true;
    if (drag.moved) {
      angle += (event.clientX - drag.x) * 0.006;
      target = angle;
      stage.style.cursor = 'grabbing';
      draw();
    }
    drag.x = event.clientX;
  });

  function endDrag(event) {
    if (!drag) return;
    var wasClick = !drag.moved && event.type === 'pointerup';
    drag = null;
    stage.style.cursor = 'grab';
    if (wasClick) {
      var group = buildingAt(event);
      if (group) lightBuilding(group);
      return;
    }
    // Settle on whichever neighborhood is closest to the front
    var nearest = ((Math.round(-angle / THIRD) % 3) + 3) % 3;
    if (nearest === current) goTo(nearest);
    else $hero.find('.orbit-bullets [data-slide="' + nearest + '"]').trigger('click');
  }
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);

  /* ---------- Buttons ---------- */

  var night = 0, nightTarget = 0;
  var skyX = 9, skyY = 4.6;   // set in resize()
  var playing = !still;

  $('#town-night').on('click', function () {
    nightTarget = nightTarget ? 0 : 1;
    $hero.toggleClass('is-night', !!nightTarget);
    $(this).attr('aria-pressed', !!nightTarget)
      .find('i').toggleClass('fa-moon', !nightTarget).toggleClass('fa-sun', !!nightTarget);
    panes.forEach(function (pane) {
      setTimeout(function () { setPane(pane, Math.random() < (nightTarget ? 0.75 : 0.2)); draw(); },
        still ? 0 : Math.random() * 1200);
    });
    draw();
  });

  $('#town-pause').on('click', function () {
    playing = !playing;
    $(this).attr('aria-label', playing ? 'Pause the town' : 'Play the town')
      .find('i').toggleClass('fa-pause', playing).toggleClass('fa-play', !playing);
    draw();
  }).attr('aria-label', playing ? 'Pause the town' : 'Play the town')
    .find('i').toggleClass('fa-pause', playing).toggleClass('fa-play', !playing);

  /* ---------- Size and framing ---------- */

  // Runs at the start and whenever the slider changes size
  function resize() {
    var w = stage.clientWidth, h = stage.clientHeight;
    var phone = w < 640;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;

    // How much of the world to show, then how far back to stand to see it
    var visibleHeight = Math.max((phone ? 19.5 : 31) / camera.aspect, 13.5);
    var distance = visibleHeight / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    var tilt = 0.4;
    camera.position.set(0, 1.4 + Math.sin(tilt) * distance, Math.cos(tilt) * distance);
    camera.lookAt(0, 1.4, 0);

    // Slide the picture over to leave room for the caption
    camera.setViewOffset(w, h, phone ? 0 : -w * 0.215, phone ? -h * 0.09 : 0, w, h);

    // The sun and moon sit lower on phones, clear of the caption
    skyX = phone ? 7 : 9;
    skyY = phone ? 2.6 : 4.6;
    draw();
  }

  /* ---------- Drawing ---------- */

  var clock = 0, last = 0, nextLight = 0, queued = false, onScreen = true, indoors = false;

  // Ask for one new picture. Does nothing when the town cannot be seen, to save battery
  function draw() {
    if (!queued && onScreen && !indoors) { queued = true; requestAnimationFrame(frame); }
  }

  // Moves everything a tiny step and draws it. While playing, it asks for the next one,
  // so this runs about 60 times a second
  function frame(now) {
    queued = false;
    var step = Math.min((now - last) / 1000, 0.05);
    last = now;

    // Move a fraction of the remaining distance each frame: fast, then gentle
    var ease = still ? 1 : 1 - Math.exp(-step * 4);
    if (!drag) angle += (target - angle) * ease;
    night += (nightTarget - night) * ease;

    if (playing) {
      clock += step;
      if (clock > nextLight) {   // one random window on or off
        var pane = panes[Math.floor(Math.random() * panes.length)];
        setPane(pane, !pane.userData.lit);
        nextLight = clock + 0.1 + Math.random() * 0.3;
      }
    }

    town.rotation.y = angle + Math.sin(clock * 0.5) * 0.05;
    busTrack.rotation.y = clock * 0.35;
    boat.position.y = Math.sin(clock * 1.6) * 0.06;
    boat.rotation.z = Math.sin(clock * 1.1) * 0.06;

    skyLight.intensity = 2.1 - night * 1.45;
    sunLight.intensity = 2.3 - night * 1.7;
    sunLight.color.set('#fff3da').lerp(new THREE.Color('#8fb0ff'), night);
    sunBall.position.set(skyX, skyY - night * 5, -9);
    sunBall.scale.setScalar(Math.max(1 - night, 0.001));
    moonBall.position.set(skyX, skyY - 5 + night * 5, -9);
    moonBall.scale.setScalar(Math.max(night, 0.001));

    renderer.render(scene, camera);

    var settling = Math.abs(target - angle) > 0.001 || Math.abs(nightTarget - night) > 0.001;
    if (playing || settling) draw();
  }

  // Stop drawing while a visitor is inside one of the houses (js/custom-section.js)
  document.addEventListener('room-open', function () { indoors = true; });
  document.addEventListener('room-closed', function () { indoors = false; draw(); });

  // Stop drawing when the slider is scrolled out of view
  new IntersectionObserver(function (entries) {
    onScreen = entries[0].isIntersecting;
    draw();
  }).observe(stage);

  new ResizeObserver(resize).observe(stage);
  resize();
})();
