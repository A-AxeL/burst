# Changelog

## 0.28.0 - 2026-12-22
- Runs on more cards. Older ones that have no full WebGPU can now use its smaller "compatibility" set, where the browser offers it (Chrome, Edge and Opera from version 146 of their engine). Burst never asked for it before. All 47 scenes were played through in it without an error, and look the same.
- Snapdragon laptops: where WebGPU is switched on by hand, Burst draws without multisampling, which is known to come out as broken rectangles on them, and smooths edges over time instead.
- Faster, with the same picture. On the desktop card Burst is tested on, at 1600 × 1000: Trinity after 12 s from 22.2 to 16.7 ms a picture, City street after 11 s from 15.2 to 10.8, Rain over a city from 18.0 to 13.8, Forest road from 11.0 to 6.8.
  - The low dust on the ground cost more than the mushroom cloud, and most of that went into looking up its own shadows. They are now looked up where they add something that can be seen.
  - In the woods every tree round you was drawn, those behind your back too. Now only those in view are: 4.7 million corners become about 1.4 million, and the picture is the same to the last dot.
  - Under a clear sky nothing looks for clouds any more.

## 0.27.1 - 2026-12-22
- Fixed: Burst could run terribly in some browsers, Firefox above all, since 0.26.1. It timed the graphics card by asking the browser when work was done. Some browsers answer up to a tenth of a second late, and then a fast card looked about 3,000 times too slow: Low quality, a picture shrunk to 640 × 400 and 19 pictures a second. The card is now timed by its own clock, and where it has none, late answers are allowed for. The same card with the same late answers now gives High quality at full size and 46 pictures a second, just as in Chrome.

## 0.27.0 - 2026-12-21
- Flicker: in rooms the whole floor, the skirting and the mouldings could go black from one picture to the next, because two drawing passes disagreed by a hair about how far away they were. Fixed. The worst flicker in the living room is down from 21 to 2.5 grey levels, about what the film grain gives.
- Flicker: the finished picture is now averaged over time, so bricks, blinds, leaves, thin edges and far streets hold still as the view moves. Measured while turning slowly: city street 7.5 to 2.7, city from above 8 to 2, forest 52 to 10. It costs 0.1 ms. Low (phones) does without, except in rooms.
- Menus: Settings has five tabs (Picture, Camera, Sound, Keys, About). Scenes are sorted anew into Nuclear, Up close, Blasts, Nature and What if, and everything you see from a street or a room is under Up close. Where you shelter is chosen in one place only, the bar at the top. Panels end above the bars at the bottom instead of running under them, and a chosen button stays readable under the mouse.
- Settings shows the version, and About says whether it is the newest and fetches it if not.
- Every older version can be played at https://a-axel.github.io/burst/versions/, with what changed in it.
- Windows laptops with a Snapdragon chip are told the real reason why Burst does not start in Chrome, Edge and Opera.

## 0.26.1 - 2026-12-21
- Starts sooner. The first picture needs only a dozen shaders; the rest are compiled when a scene first needs them. On the desktop card Burst is tested on: first picture after 1.2 s instead of 6.2 s.
- No more stutter. The cloud physics used to do whole steps in one picture, up to sixteen of them, with several quick pictures in between. Every picture now gets an even share, and pictures come at an even beat that fits the screen and the card. Trinity: the slowest one in a hundred went from 47 to 25 ms, City street from 59 to 29 ms.
- Slow cards start light. The card is timed at the start and the quality follows from that, very slow pictures shrink at once, and at most four shaders compile at a time. Too much work in one go can make Windows restart the graphics driver and take the browser with it.
- If the browser does go down while Burst is running, the next start is one quality lower and says so. If only the driver restarts, Burst starts again by itself.
- "Turn on graphics acceleration" was shown for every kind of refusal. Burst now keeps asking for the card, starts when it gets it, and says what is really wrong: no acceleration, an old card or driver, no WebGPU in this browser, or an http address (which it changes to https itself).
- Changing the picture size no longer flashes, and it is only raised again when the card is sure to manage it.

## 0.26.0 - 2026-12-21
- No more trembling ground far from ground zero. Every place is now worked out from the eye instead of from ground zero. 500 km out the old way was off by up to 4 cm and 2,000 km out by 17 cm, differently in every frame; the new way stays within 0.02 mm even 8,000 km out. The finest ground patterns are placed with whole numbers for the same reason.
- The far country follows the real height map, on every scene and every spot you pick: the Alps, the Himalayas and the Nevada ranges stand where they stand, with bare rock on steep slopes and snow where it is cold enough. The program and the picture read the same numbers, so the camera no longer floats above or sinks into far hills.
- Anywhere on Earth can be looked at from close by: real ground in the colours of the satellite picture, waves on the sea, woods where the map has woods. Before, it was a blurred patch of the picture.
- Ridges too fine for the ground mesh are left out of it and lit pixel by pixel instead, so mountains no longer crawl as you fly.
- Sound: the crackle is gone. In the blast it came from the way tearing was made, out of about 110 to 160 single clicks a second; it is now a fluttering noise (2 to 5 a second are left, about what plain noise has). The wind, fire and rumble loops also clicked each time they came round, and fires popped too often and too sharply. The blast no longer goes through a hard clipper.

## 0.25.0 - 2026-12-21
- Debris lands on the real ground outside a house, instead of hanging 22 cm above it, and comes to rest on pieces that are already down.
- Debris is kept out to 160 m instead of vanishing past 40 m. In the Annie scene half the house ends up more than 25 m away, and the furthest pieces at 80 to 90 m.
- Long boards and studs lying on an edge rock and stop, instead of rolling on for ever (which also kept costing time).
- A piece of wall or roof that lands hard knocks up a puff of plaster or wood dust and a few splinters. Pieces flying fast trail dust. The wind behind the shock lifts low sheets of dust and grit off the ground around the house.
- Dust, smoke and splinters outside a house are lit by the sky and the sun, not by the lamps inside, and splinters are no longer held inside walls that are not there any more.
- Phones (Low): a house breaks into bigger pieces, about two thirds as many, and the physics takes one step a frame while the pieces fly. The worst frame of the Annie collapse goes from about 21 ms to 8 ms on this machine.
- Fixed: a lighter, noisier band along the edge of the picture when the view shakes or turns in thick dust.

## 0.24.0 - 2026-12-21
- New scene, Annie house: Upshot-Knothole Annie, Nevada 1953. 16 kt on a 91 m tower and a two-storey wooden house 1,070 m away, seen from a steady camera on the ground outside it, as the test was filmed. The heat pulse chars the front of the house and the paint smokes; about two seconds later the shock arrives at nearly 8 psi and takes the house apart down to the foundation and the chimney stub. You can walk round it, or go in. The real shot was at 5:20 in the dark; here the sun is just up.
- Houses are buildings you can walk out of. Walk into the front door and it swings open; outside you walk on the ground, step down off the porch and walk back in. The walls are boards and siding over plaster, the roof is shingled panels on rafters with eaves and gables, and there is a foundation, front steps and a brick chimney. Every piece is its own body: the shock throws, lifts or drops each one.
- The shock now reaches the house when you are outside it too (before, it only did when you were in it).
- Once a house is wrecked, what stood on its walls comes down after them, the upper storey and the roof last. Past about 4 psi no wall of a frame house stays up.
- Fixed: pieces that were due to fall a moment later could be forgotten and stay hanging in the air. This affected every room.
- The outside of a house is lit by the sky and the sun, not by the lamps inside it. Shadows and scorch now cover the whole outside, roof and chimney included.
- Clocks have hour, minute and second hands, and stop at the moment of the shock.
- The noise when the ground starts shaking indoors is now window panes rattling in their frames and the wooden frame creaking, instead of the chirping.
- The sound of the shock is made again from its parts: the push of the pressure wave, the boom it rings out of the ground, the sky rumbling on in bursts, the roar of the wind behind it, the crack of its front and things tearing. Up close it is no longer a burst of hiss, and its weight sits where a phone or laptop speaker can play it. Far away it stays a dull boom with rolling thunder.
- Wind and leaves use pink noise instead of white, and fires crackle under their roar.
- Fixed: curtains had been drawn with the siding's board pattern.

## 0.23.1 - 2026-12-21
- Fixed: 0.23.0 could stop at start with "Could not start the renderer: Failed to fetch". The embedded planet maps and sounds were read with a browser request that some page hosts block; they are now decoded directly. If a planet map still can't be read, the simulator starts anyway with a plain Earth instead of stopping.

## 0.23.0 - 2026-12-21
A clean-up and speed-up. Nothing looks different except where noted: the old and new versions were rendered side by side from the same starting point, and the pictures match pixel for pixel.
- Starts about a third faster. The rooms (their shaders, picture atlas and shadow maps) are made the first time you go inside, not at every start, and the embedded sounds and planet maps are decoded by the browser itself instead of a slow loop.
- On Low, the phone setting, the planet maps load at half size: about 90 MB of graphics memory instead of 360 MB. Seen from the ISS on a phone, the Earth is a little softer.
- The sky table is worked out again only when the height of the eye, the damp, the sun or the moon changes, instead of every frame.
- Room physics during a collapse costs about a fifth less: pieces in mid-air skip their contact tests, falling bits look only at the surfaces under them, and less memory is churned.
- Fixed: faint seams between the pieces of a wall or ceiling, from 0.21 and 0.22.1. While a piece is still in place its hidden sides are not drawn, and the plaster runs on from piece to piece.
- Unused code removed: functions, constants and variables nothing called or read.

## 0.22.2 - 2026-12-17
- Rooms read their geometry as plain words, two groups of four numbers to a corner, instead of a group of three followed by single numbers. Some phone graphics drivers misread that layout, which would leave only the glass of a room showing.
- A graphics report under Settings. It shows the graphics chip and its limits, any errors it reported, whether the noise texture came out right, whether the room's corners read back as written, and what the clouds produced across the middle of the screen. A note appears the first time the chip reports an error.

## 0.22.1 - 2026-12-17
- Fixed: rooms drew nothing on some phones. The room is drawn twice, first for depth and then in colour where the depth matches exactly. Some phone graphics drivers compute those depths a hair apart, so nothing matched. The colour pass now allows for that.
- The noise that gives clouds, dust and vapour their texture is made in sixteen small pieces at load, checked, and made again if it came out blank. A phone can cut short one long graphics job without reporting it. This is the likeliest cause of the smooth white fireball with a cut-off bottom, and of flat vapour.
- The sheet of dust and vapour the shock drags along the ground thins out toward its outer edge, instead of ending in a hard circle at large yields.
- Where a cloud stands in front of both sea and sky, the step that sharpens cloud edges no longer breaks it into blocks along the horizon.
- Low goes back to 96 cells across the blast: 64 was too coarse for the thin vapour shell. The cloud is computed at slightly fewer pixels instead.

## 0.22.0 - 2026-12-17
- Low is now the phone setting, and phones start on it. It uses a coarser grid for the blast (64 cells a side instead of 96), fewer steps through the cloud, at most 1.25 screen pixels per point, smaller shadow maps (1024 instead of 2048) and fewer particles.
- A thumb stick on touch screens, for walking in Ground view and in the rooms and for flying, with arrows to climb and sink in Fly view. The hints say what to do with your fingers instead of the keys.
- A phone on its side gets its own layout: icon-only buttons down the left, panels the full height of the screen, a compact bottom bar beside the open panel, the camera bar hidden while a panel is open, and the readings on the right.
- Upright on a phone, the camera bar is more compact, and the row of rooms scrolls instead of wrapping. The readings move down to stay clear of the bars, however many rows those take.
- On touch screens, a button you have just tapped no longer stays greyed out (the hover look stuck after a tap) and shows as selected.

## 0.21.0 - 2026-12-17
- Fixed: walking inside a room went wrong whenever the room did not face the same way as the world. W could walk you backwards or sideways, and D to the left. Walking now always follows where you look.
- Fixed: when the blast knocked you over inside a room, the whole room could jump to a new spot in the street.
- Walls break in pieces. The house walls are courses of plaster and brick, about half a metre each, over studs. They hold hardest at the corners, the floor and the top, and give first in the middle of a span and at the corners of the window and door. A moderate blast punches a ragged hole in the wall facing it. A stronger one brings most of the walls in.
- Damage comes in order. The wall facing the blast goes first and flies in at up to 30 m/s, the side walls a moment later, and the back wall falls outward. The ceiling sags and comes down over the next second or so, in 70 pieces that swing down from one edge. The roof is torn off and thrown, instead of vanishing.
- Doors are torn off their hinges in a strong blast.
- The office's side and back partitions break up too. In the basement, the boards of the floor above give way between the joists. The car has a bag, a phone, a can and papers that fly about.
- Debris and furniture come to rest instead of trembling on the floor.
- Cracks run and branch along a few lines instead of covering every wall in a net.
- The dust after a collapse is thinner and clears in seconds, so you can see what happened.

## 0.20.0 - 2026-12-17
- Five rooms to live through a blast in, under Camera: a living room, a car stuck in traffic, a high-rise office, a basement and an observation bunker. Each has its own scene under Scenes > Inside, and each can be placed anywhere on any ground.
- What is inside them is modelled and lit, not painted on: daylight and the flash cast soft shadows from the window frame, the curtains and the furniture. Light bounces off walls and floors, the flash included, and lamps shine and cast shadows of their own. Floors, tiles and glass mirror the room. Dust hangs in the air and shows the light shafts.
- The flash scorches what it falls on and leaves the shapes of whatever stood in the way. Curtains catch fire and small fires burn on what the flash lit.
- The shock breaks the windows into shards that fly in. Doors swing, lamps swing on their cords, loose things tumble and slide, and ceiling tiles drop. Plaster and concrete crack. At high enough pressure the walls and the roof come in, the car rocks, slides and rolls, and the office sways and falls with its tower.
- The sound of the blast is now worked out as the pressure your ear gets over time: the crack of the front, the roar of the wind behind it, and echoes from the buildings and trees really standing around you. Walls and closed windows muffle it according to what they are made of, and each room rings in its own way. Inside there is the hum of the fridge, the fan, the engine, a clock and the emergency broadcast. Glass, wood, metal and plaster make their own sounds when they hit something.
- Clouds look deeper: their folds shade each other at two distances, and light from the sky above and from the ground below falls on them from its own side.

## 0.19.0 - 2026-12-17
- Old clouds are solved by the same fluid as young ones until nothing is left of them. Before, the fluid stopped after ten minutes and a frozen copy was drawn out by the wind for hours. Now the air stirs the cloud apart, dust sinks out of it, ice snows out, and droplets dry up. A 20 kt cloud is gone within the hour, one of 10 Mt is down to a last haze after two, and one of 4 Gt takes most of a day.
- Fixed: the horizon, the sky and the sun showed through thick clouds. The haze in front of a cloud now holds only the light of the air between you and the cloud.
- Fixed: above 40 km the air was taken to hold more than a kilo of water per kilo of air. Any stir up there grew a white drum out of nothing.
- Fixed: mixing could make dust out of nothing in fast flows and on coarse grids.
- Clouds climb higher: after ten minutes Tsar Bomba is at about 63 km, Castle Bravo 35, Ivy Mike 28, Hood 12, Trinity 10. No two runs are quite the same. The strength of the small eddies is now the textbook value (Lilly's 0.17, it was 0.23), and desert air cools with height as it does over Nevada.
- Sounds made on the ground fade as you climb, also those already playing, and things stop falling down ten minutes after the shock.
- Fixed: once the air had calmed down the solver took steps of minutes, too long to follow air that bobs up and down, and the swing fed on itself. Clouds of a gigaton and more came apart hours later.
- Fixed: the smoke over a burning city never ended. Each fire now burns out, most within the hour.
- Cars no longer vanish where a street stops at a park or the river. They turn the corner.

## 0.18.0 - 2026-12-17
- One kind of car at every distance. Before, a car turned from a plain box into a smooth body as you came closer, and often into another model. Now there is one boxy body with far more on it: doors, handles, seams, grille, lamps, number plates, mirrors, bumpers, seats behind the glass and proper wheels.
- Five kinds: saloon, hatchback, off-roader, van and pickup. Dents and broken glass look the same near and far as well. Brake lights come on at the flash.
- Only the cars in the picture are sent to the graphics card.
- The town is one piece. There used to be 164 islands of a block or two lying in the fields, each inside its own ring of streets.
- The edge of town has a verge, a hedge with trees in it and smallholdings behind. No pavement, parked cars or lamps on the side where the fields begin.
- Fields show the swaths of the drill and the wheel marks of the sprayer, and hedges look like hedges.

## 0.17.0 - 2026-12-16
- Fixed: the picture was blurry even on Ultra. When the graphics card fell behind for a moment, the whole picture was drawn at down to half size, without a word, and often stayed that way. Ultra now always draws at full size. If it cannot keep up, only the clouds are drawn softer. High can go down to 85%, and comes back sooner.
- Settings shows the size that is really being drawn. A smaller picture is brought up to the screen with a sharper filter.
- Fixed: city trees vanished when you came within 150 m. They now have a trunk, boughs and single leaves there. They sway, scorch, lose their leaves and fall in the blast.
- Fixed: cars parked on open water, and flat painted cars lying on the road among the real ones. The painted ones now start only where the real ones end, in the same places and colours.
- Traffic drives. It keeps right, crosses junctions without collisions, and brakes at the flash.
- The river lies below the streets between stone banks, and its bridges have piers, railings, pavements and lamps.

## 0.16.0 - 2026-12-16
- Stems. A bomb on the ground leaves a crater of crushed rock, at sea the crushed reef it stood on, and the draught under the ball now carries that up. Ivy Mike, Castle Bravo and RDS-1 have full stems with a wide foot.
- Clouds over the desert climb higher, nearer to what was measured in Nevada: the lowest five kilometres of desert air are well stirred and hold a cloud back less.
- Bursts of tens of megatons climb higher again. How long rising gas can keep swelling now depends on its size against the depth of the air, and not on one fixed speed.
- Fire in buildings is inside them. It breaks out of one window after another, licks up the wall, leaves soot above, and burnt-out rooms go dark.
- Blast damage takes out whole bays between floors instead of round holes.
- A building stands or falls as one. Before, the top of a tower or a box on its roof could stay hanging in the air.
- Deeper light and shade in the dust over a city when you are down in it.

## 0.15.0 - 2026-12-16
- Calmer clouds, with nothing steering them. Measured against the orderly roll of the cloud, the random churn a minute in is down by about a third to a half.
- Where the churn came from: the fireball started out too rough, and for big bombs far too rough, because that roughness grew with the size of the bomb (60 m/s of noise in Ivy Mike). Real fireballs are nearly smooth.
- The lightest gas was pushed up about 40% too hard, which drove a jet through the top of the cloud. The kick from the ground is half as strong.
- Eddies now trade momentum and not speed, so a wisp of hot gas cannot shove cold air about, and each side loses exactly what the other gains. Glowing gas evens out by its own light. Calm air at dawn and at night is calm.
- Fixed: gigaton bursts grew into a flat white drum. Gas thrown above 35 km thins out no faster than sound lets it, what is flung into near-vacuum falls back, and smoke up there is as faint as it would be.
- Fixed: after a huge burst the wind tore dust off untouched ground all the way to the edge of the simulated box, which showed as a square slab.
- Fixed: at 16x speed and more, eruption columns collapsed because each step was too long. Fast time now takes several shorter steps.
- High, icy parts of a cloud look dirtier and less like cotton wool.

## 0.14.0 - 2026-12-16
- Mushroom clouds form by themselves. Four helpers that shaped them are gone: smoothing the cap round its axis, holding back its middle, a ready-made roll, and a stem whose width and dust were looked up in a table. So is the swirl booster.
- In their place: the shock that comes back off the ground and throws the fireball up, eddies too small for the grid (Smagorinsky), gusts of every size in the air, hot gas that is as light as it really is, dust torn loose by the blast and by whatever wind really blows over the ground, and ground heated by the flash.
- So no two clouds are alike. Low bursts roll up into a clean ring, bursts on the ground come out ragged, high ones have a pale stem or none.
- A ring of fire. Only the skin of a fireball can cool by shining, so the heart of the ring glows on while the outside has turned to smoke. Best seen from below in Upshot-Knothole Grable, 10 to 30 seconds in.
- Smoke has the colour of what is in it: soil, soot, bomb vapour, water, and the brown nitrogen dioxide every nuclear fireball makes. White only where water has condensed. The surface is harder, streaked and dirtier, and drawn at twice the detail on High and Ultra.
- Fixed: gas rising faster than 160 m/s stopped expanding, which kept the largest clouds about a quarter too low.
- Cloud tops now come out at 60 to 90% of the recorded heights. They are no longer steered towards them.
- From space: NASA's satellite maps at twice the detail, weather with real height and shadows, sun glint on the sea, and air as clear as it should be.
- Colours respond like film. The camera stops down for a fire at night, so flames keep their colour.
- The city has brick, stone, plaster and glass, street trees, roofs with machinery, suburbs and woods. Denser firs in the forest.
- The panel is sorted anew: Scenes, Build, Place, Weather, Fallout and Settings down the left, with scenes in five groups and Build in three steps. Cameras sit along the top, and the loaded scene stands next to Detonate.

## 0.13.0 - 2026-12-16
- Clouds rise, spread and fade by physics. The fluid now knows the real temperature, pressure and humidity at every height, and water condenses, warms the cloud, rains out and evaporates. Nothing steers the cap any more.
- No more scripted fade. An old cloud thins because eddies mix it into the air around it, wind shear pulls it apart, dust settles out of it and its water evaporates.
- Sizes come out of that close to the real ones: heights within about 15% of published figures from a few tons to 15 Mt. Clouds of 10 Mt and more are still narrower than real ones.
- Stems are wider at the foot, narrower in the middle, and the right size next to the cap.
- New kind of explosion: volcanoes. Straight up, sideways, or under the sea, with a mountain, lightning in the ash, and columns that fall back on themselves when they get too big. Scenes: Hunga Tonga 2022, Mount St. Helens 1980, Pinatubo 1991 and a supervolcano.
- New: bursts in space. No cloud, no bang, but an artificial aurora along the Earth's magnetic field. Scene: Starfish Prime 1962. Heights can now be set up to 1,000 km.
- More scenes: the N1 moon rocket, the double explosion of Tianjin, a string of comets. Rocket fuel joins the gas tanks.
- New view: ISS (key 6). 420 km up at 7.66 km/s, on the station's real orbit, with a longer lens for small or distant clouds.
- Fixed: explosions that start no fires could make the ground glow white in forests.

## 0.12.0 - 2026-12-16
- A whole planet. Real continents, seas, rivers, mountains and ice, with weather, night lights, sunrise and sunset lines and a thin blue rim of air.
- Zoom out with the wheel from any explosion until the Earth hangs in space, or press Planet (key 5). Drag to turn it.
- Click anywhere on the globe to make that ground zero. The ground there (desert, city, ocean, ice, forest) is worked out from the map, and the sun stays where it is, so the dark side is dark. Place also has a box to type a city or a latitude and longitude.
- Every historic scene stands where it really happened.
- Everything is curved now, not only the ground: buildings, clouds, dust, fireballs and shock waves all go through the same bend.
- The sun follows the real latitude and time of day. Hills on the horizon are as high as the real ones nearby.
- Explosions mark the planet: city lights go out, weather is swept away, ground burns, and the largest impacts glow in their crater and throw a veil of dust and falling fire round the world.
- Above about 54 quintillion kilotons the Earth comes apart.
- "In the air" never picks a height above 40 km, where there is too little air left to carry a blast.
- Zooming far out now works for small bombs too.

## 0.11.1 - 2026-12-15
- Every slider can be set exactly. Click its number and type, with units if you like (583 m, 1000 ft, 2:30 pm, 1/100), or use the new minus and plus buttons. Hold them to keep going, Shift for finer steps.
- The handle stays under the hand. The weight and distance sliders used to change their range while being dragged and jump away.
- Sliders stop on round numbers, and the arrow keys no longer get stuck on them.
- A burst height you set yourself stays put when the weight changes. Airbursts and buried bursts still follow the size of the bomb.
- Typed weights are kept exactly instead of being rounded to three digits, and the unit you pick stays.
- A wanted amount of TNT can be typed under More settings, and the weight follows.
- Wind direction reads like a compass.
- Fly speed settles at 0 m/s when you stop, instead of showing numbers like 1.9e-13.

## 0.11.0 - 2026-12-15
- Every explosion starts from its weight. Pick what it is, type or drag how heavy it is, choose the options, and the panel works out the TNT from there and shows the sum.
- How many times stronger than TNT each kind is comes from real ones: for atomic and hydrogen bombs you choose how good the design is, from the first ones to the best ever built.
- No upper limit. The slider stretches, x10 can be pressed for ever, any weight can be typed. Blast, fireball, crater, cloud, camera and clock all scale far past a gigaton.
- The panel is rewritten in plain words, the answer stays in view, and weights and explosions are compared with things people know. Rarely needed settings moved under More settings.
- The real nuclear tests carry the weight of the real bomb. New scene: the end of the dinosaurs.
- Rocks wider than 250 m are drawn as a mountain of rock with a glowing front. The widest craters are shallow, as real ones are.
- Far-off ground no longer shows a fine moire pattern.

## 0.10.0 - 2026-12-15
- Build panel: nine kinds of explosion, each with its own settings. Fission, hydrogen, antimatter, conventional, fuel-air, gas tank, stockpile, asteroid and orbital rod.
- The panel shows what the current choice does: energy, fireball, how far houses collapse, windows break and people burn, and the crater.
- Each kind has its own fireball, smoke colour, blast, heat and crater. Chemical fireballs are ragged and soon turn to smoke.
- Glowing fragments from steel cases, munitions and impacts. Fireworks go off in coloured shells. Munitions keep exploding for ten seconds.
- Asteroids and rods fall from the sky with a bright head and a trail. Size, speed, angle and material decide whether a rock bursts in the air or digs a crater.
- Nine new models to look at, outsides only, scaled to the size chosen.
- Twelve new scenes: Halifax, Sailor Hat, Minor Scale, Beirut, Meteor Crater, Tunguska, Chelyabinsk and five made-up ones.
- Huge clouds no longer stay hot. Gas cools as it climbs into thin air, the biggest bombs cool sooner, and the heat keeps fading after ten minutes, when it used to freeze.
- Reset silences everything: falling glass, trees, alarms, the long roll and its echo used to play on for up to 20 seconds. Pausing now holds sounds and carries on from the same place.
- In the middle of the city the orbit view looks down over the roofs instead of from inside a building.

## 0.9.3 - 2026-12-15
- Debris, bricks and planks are solid: they hide what is behind them, cast and receive shadow and fade into the dust with distance. Before, they were see-through boxes.
- Each piece is thrown once when the shock hits it, follows its own patch of ground, bounces, slides and comes to rest on a flat side. It no longer respawns in slow motion or goes missing at high speed.
- Motion streaks point along the path as seen from the eye, so they fan out from the blast instead of falling like rain.
- Pale outlines and speckles round trees, lamp posts, cars and debris are gone. Haze in front of a leaf was being blended over time with haze in front of the sky behind it.
- Flames sit on walls, roofs, rubble heaps and along fallen trunks, with separate tongues, instead of cones over open ground.
- Litter is sparse and almost absent before the blast. Glass glints only when a splinter mirrors the sun. Leaves are leaf shaped. Dust specks and ash no longer look like snow.
- Scraps, leaves and glass are shaded by the dust and clouds above them instead of glowing in the murk.
- Rain, ash and swaying grass stop on pause and slow down with slow motion.

## 0.9.2 - 2026-12-15
- The upper air glows over the biggest bombs: a shell of green near 100 km and red above it, spreading with the shock and fading over several minutes.
- The gigaton cloud flattens into one broad pancake instead of a dome on a ring, and cools as it ages.
- Kiloton clouds rise about as high as the real ones did: near 9 km for Trinity and 10 km for Little Boy, up from about 5 and 7.
- Ribs on heaped clouds, rings on the Baker dome and streaks in the blast mist are gone. Rays start at a random offset that covers a whole step, and come back in with short steps when they touch a cloud.
- The city costs the processor far less: about 1 to 2.5 ms a frame instead of 6.

## 0.9.1 - 2026-12-15
- The stem stays joined to the cap: a draught follows the cloud up and leans with the wind. Trinity no longer comes apart.
- Caps no longer grow a second cloud out of the top. The middle of a cap cannot outrun the ring around it, and the heat of condensation follows the climb of the whole cloud.
- Sunrise haze over the ground is grey-mauve instead of olive.
- Standing far out (over about 13 km) no longer puts the viewer under coarse terrain: the fine part of the ground follows the viewer.
- Very large clouds stop glowing once the sim hands over to drifting.

## 0.9.0 - 2026-12-15
- Yields up to 1 gigaton, with a preset for Gnomon, the 1 Gt bomb proposed in 1954 and never built.
- What changes at that size: the part of the blast that bursts out of the top of the air no longer counts towards damage below, heat is limited by the curve of the earth and carries further over the haze, the upper air glows red as the shock passes through, dust walls stop growing with the blast, and daylight dims afterwards.
- The panel shows how hard the ground shakes, as an earthquake magnitude, and how much of the blast is lost to space.
- Blast tables reach 1500 km, the distance slider 1000 km.
- New edge of town: a ragged border with streets of pitched-roof houses, gardens, drives and hedges, then six tree-lined roads, villages, farms and copses among the fields. Streets and sidewalks no longer run out over grass.

## 0.8.0 - 2026-12-15
- Flat maps. Terrain, buildings, trees, clouds, dust and shadows now share one level ground that runs to the horizon, with a sky made to match it from high up.
- Ground dust stays. The wall of dust keeps its billows, drifts with the wind and thins over half an hour or more. What hangs on far out gathers in separate low banks.
- Fixed a fault in the fluid solver, there since 0.6.0: the step that keeps caps round was amplifying ripples in the air, so on High and Ultra winds around an old cloud grew past 200 m/s and tore it apart.
- Caps retuned without that fault: small-eddy mixing fills them in, rise heat depends on yield.
- Old clouds dissipate: they dry out from thin spots, break into banks and streaks and fade within about three hours. The fallout haze no longer hides them behind a brown blob.
- Crossroads Baker rebuilt from photographs: mist dome, crown of water, white disc, a fleet of ships. The column falls back and rolls out as a base surge instead of rising like a hot cloud.
- Fixed underwater and buried bursts standing still for a few seconds and then jumping.
- Fixed the six-warhead salvo, broken by the second bomb's first instant.
- Softer ribs on heaped clouds.

## 0.7.0 (2026-12-15)

Added

- Fifteen real detonations from Trinity (1945) to Davy Crockett (1962) replace most of the made-up scenes, with their real yields, heights, times and settings. Any of those bombs can be loaded into your own setup
- Bomb view: a model of the actual bomb, tower, barge, balloon or shell, from the outside. Detonate there and time runs by powers of ten, from billionths of a second on: the case glows through, the fireball breaks out, guy wires flash into spikes
- Best height calculator: the burst height that carries a chosen pressure furthest
- New interface: five sections in a rail, one drawer at a time, a bar along the bottom for time and camera, and readings that say what the numbers do to people and buildings
- Scenes grouped by kind. Burst height buttons: buried, surface, airburst, high
- After ten minutes the cloud leans, shears and frays with the wind for hours, and the camera pulls back to keep it in view

Changed

- Airbursts reach as far as they should. The wave bouncing off the ground now adds to the first one (the Mach stem), fitted to published figures
- Ice caps are thin hoods that hug the top, and only form in really damp air (from about 60% humidity)
- However fast time runs, the old cloud takes at least a minute and a half to thin out

Removed

- The purple after-image the flash burned into the view

Fixed

- Ice caps and rings no longer jump: the cloud top is measured to 1/64 of a block and followed smoothly
- The cloud layer no longer vanishes inside the simulation box, shows a bright square, or turns into stacked slices, and it follows the curve of the earth
- Nearby cars were drawn as a tailgate only. Now the whole car is there
- A dark square that followed the camera when the sun was low
- Pavements no longer run on past the edge of the city

## 0.6.0 (2026-12-15)

Added

- Choose what the weapon is made of: fission core, fusion share and jacket (lead, uranium, none, sodium, gold, tantalum, cobalt). It changes the yield, the fallout and the radiation flash
- Simulated fallout: 4,500 grain-size parcels taken from the simulated cloud, carried by a wind that turns with height, sinking at real grain speeds, washed out by rain
- Fallout map with dose rate now, dose so far and two-day dose. Click it to stand there. The ground can be painted too
- Radiation flash, fallout and dose at the camera, shelter choices, Geiger counter, ash, rain and black rain over burning cities and forests
- Cloud cover: clear, high, broken, overcast, rain. The blast tears holes in it, sends rings through it and lifts it into ice caps
- Speeds up to 100,000x, with the sun moving, and a wind direction control
- Six scenarios: broken clouds, overcast, rain over the city, forest surface burst, cobalt jacket, neutron warhead
- Rubble heaps, slabs and beams where buildings came down. Cars nearby are modelled, crush and burn out
- `test/fallout.js`: hours-long run that checks the cloud stays a sane size

Fixed

- Clouds no longer grow without limit. Faint old dust was boosted until it counted as cloud, which grew the box, which boosted it more. Condensation heat also never ran out
- Mushroom caps are even on Ultra
- Dust and smoke no longer appear before the shock reaches the ground
- The ground reaches the horizon when seen from very high up

Removed

- Breathing and coughing sounds

## 0.5.0 (2026-12-15)

Added

- A real city plan: winding river with bridges, parks, a diagonal boulevard, a ring road, lawns, coloured house roofs and tens of thousands of trees
- Smoke columns over burning districts and forest, leaning with the wind and drawn toward the burst

Changed

- Clouds form a proper cap, ring and stem. The fireball starts as a nearly smooth ball set rolling by the reflected shock, instead of splitting along large random lumps
- Airbursts draw a thicker stem of dust up beneath the cap
- Dust at the base is traced finely enough to show its billows, with dark creases and real shadowed sides
- Fires burn in clusters and spread, instead of even speckles
- Condensation clouds are patchy and clear sooner, so they no longer smother large bursts over the sea
- Haze is thinner and less blue

Fixed

- Bright horizontal stripes across large fireballs

## 0.4.0 (2026-12-15)

Reworked against photographs of real tests (Grable, Priscilla, Charlie, MET, Castle, Crossroads).

Added

- The shock tears dust off every building and leaves off every tree as it passes, from street level to orbit. Scorched faces smoke until it arrives
- Farmland, hedges, tracks and woods around the city
- Desert scrub and dry washes

Changed

- Clouds have crisp billows with shaded creases. The carving noise keeps its contrast, refreshes before it streaks, and frame blending follows the moving gas instead of smearing it
- Fireballs are mottled: white and yellow upwellings under cooler red-brown smoke
- Dust at the base piles into tall, lit billows and thins to clear ground instead of a sheet to the horizon
- Forest scorches rust-brown at a distance and black close in
- High cloud is drawn-out wisps instead of repeating dashes, and the horizon is paler
- Forest airburst scenario is drier, so the condensation dome no longer hides it

## 0.3.1 (2026-12-15)

Faster

- The fluid steps only when the gas has moved far enough to matter, and each step is spread over several frames. Between steps the cloud is carried along its own velocity, so motion stays smooth
- Buildings out of view are skipped, for the camera and for each shadow map
- Ground detail too fine to see is no longer sampled, and triangles share vertices
- Automatic resolution follows measured GPU time. On a 60 Hz screen it could drop but never climb back

Fixed

- The siren jumped in pitch every 4 seconds and chirped when switched on. It is now two motor sirens across town that spin up, wail and coast down
- Sounds out of place: birds and crickets in the desert, creaking metal and dogs in the forest, crackling fire over sand, snow and sea, footsteps on water
- Trees now break with real wood cracks and torn undergrowth

Added

- `test/sounds.js` plays every place by day and night and fails if a sound does not belong there
- `test/walk.js` checks that walls stop the viewer

## 0.3.0 (2026-12-15)

Added

- Real recordings for everything the blast acts on: 45 clips covering glass, timber, falling trees, metal, traffic, horns, car alarms, birds, crows, dogs, crickets, fire, sea, footsteps, breath and coughing. All are public domain (CC0), credited in `sounds/README.md`, and built into the page so it still works offline
- Shadows from the sun and from the fireball, in the city and the forest
- Street level: shop fronts with signs and awnings, doors, plinths, sills, pedestrian crossings, manholes, roof units
- Cars with bonnets, pillars, spoked wheels, door seams, lights and plates
- Civil defence siren (Siren button or N). It winds down when the power goes
- Damaged buildings and trees keep coming down for minutes after the blast
- Walls stop you while walking or flying slowly, until they are blown in

Changed

- The boom, wind, rumble, tremor and heat are still simulated
- Blast dust is rebuilt: streamers carried outward by the wind, billows lit by the sun, a ragged front
- Dust over snow is airier, and the sea raises thin spray instead of an opaque sheet
- Shaded walls catch light bounced off the street
- Soot lands in patches instead of an even brown

Fixed

- From above, ground dust was a flat cut-out disc with thin stray arcs and a faint diamond outline. Thin layers were being stepped over, and nothing lit them
- Cars hit by the blast could end up standing on their noses
- Desert and road surfaces showed a repeating tile pattern

## 0.2.0 (2026-12-15)

The view from the ground.

Added

- Forest: full trees, undergrowth and a dirt road. Needles scorch green to yellow to black, trees smoke, burn, whip, snap and fly
- City: cars, lamp posts, pavements, road markings, brick and window detail. Glass breaks, walls tear into ragged holes, cars roll, alarms sound where it was survivable
- GPU particles driven by the blast wind: dust, leaves, paper, glass, grit, embers, ash, bricks, branches, smoke off hot surfaces
- Flames, heat shimmer, a rolling dust front, outward wind followed by the pull back
- Viewer effects: ground tremor ahead of the blast, knock-down, shaking, concussion, flash burnt into vision
- New synthesised sound: birds, traffic, mains hum, sizzle, tremor, shock, wind, glass, timber, rubble, alarms, ringing ears, fire
- Heat and blast wind at the camera on the HUD
- Scenarios: City street night, City street day, Forest road

Changed

- Ground camera stands at eye level in the road, facing ground zero
- Auto speed stays at real time on the ground until the shock has passed
- Walking is at walking pace


## 0.1.2 (2026-12-14)

Fixed

- Clouds turned see-through in a cylinder shape wherever a dust ring was behind them. Rays starting on the wall of the simulation box could round to just outside it and leap to the next dust ring, skipping the cloud
- A glowing ball flew around as a fireball faded. The light's position was rounded badly at low brightness; it is now precise, eased, and as wide as the glow
- Dust rings had a flat lid and hung around for minutes
- Rays could run out of samples with several bombs on screen
- Ground curved away from the camera while clouds did not, so distant clouds floated

Changed

- Smoother cloud surfaces, more samples per ray
- Clearer air, so distant clouds wash out less
- Mountains stand further back for large yields


## 0.1.1 (2026-12-14)

Fixed

- Ultra turned the cloud into a growing cube. The pressure solver slowly diverged because the walls of the grid sat in a different place on each multigrid level. High had the same fault, growing slower
- Large buried and underwater bursts were cut off by the simulation box. The ground layer now counts when the grid grows, and the edge fades in a circle
- Clouds stopped far too low. Condensation now heats the rising cloud. Measured top: 21 kt 10.6 km, 1 Mt 18.6 km
- Purple tint on haze and shaded ground
- Turbulence and damping no longer depend on frame rate

Added

- Speed slider 0.01x to 100x, ten presets, single step, measured speed on the HUD
- Cameras: eased motion and transitions, orbit pan, ground walking and lens zoom, fly speed, mouse lock, field of view, follow/aim toggle, terrain collision


## 0.1.0 (2026-12-14)

First playable version.

- 3D fluid solver: heat, dust, condensation, stratified atmosphere, multigrid pressure, grid that grows with the cloud
- Ray-marched clouds with sun shadow, internal glow and advected detail
- Shock front, thermal flash, condensation dome, dust skirt, craters, breakable buildings, tree blowdown
- Desert, city, ocean, snow, forest
- 11 scenarios, 10 t to 100 Mt, buried to 100 km, up to 6 warheads
- Orbit, ground and fly cameras, procedural sound, blast rings

Known limits

- The shock front is computed from blast curves, not by the fluid solver
- Detonations past the sixth replace the oldest
