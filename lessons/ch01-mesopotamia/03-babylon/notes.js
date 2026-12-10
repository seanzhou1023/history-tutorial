/*
 * Lesson 1.3 — class-notes worksheet quiz.
 *
 * The text is copied word for word from the original 6-page worksheet
 * ("Part I: Old Babylonian Empire" … "Decline and Fall"), including its
 * punctuation. Every handwritten blank becomes a multiple-choice pick:
 *
 *   {answer|distractor|distractor|distractor|#flags}
 *     first item   = the answer written in the notes
 *     #s2, #s3 …   = the printed blank is split into 2, 3 … short lines (one per word)
 *     #g:name      = blanks in the same group accept their answers in any order
 *                    (e.g. “thick and tall”); every group answer is offered as an option
 *
 * Text formatting: *italic*, ^superscript^. Use curly quotes/apostrophes (’ “ ”) only.
 * Blocks: part (Part heading), h (section heading; slide = lesson page to review),
 *         li (• bullet), ol (numbered; n, ind = indent), sub (○ sub-bullet),
 *         fig (decorative picture floated on the right, like the worksheet).
 *
 * Typing mode (`typing` below, keyed by the answer): capital letters, punctuation,
 * a leading “a / an / the / King” and small spelling slips are always accepted.
 *   alts: other answers that also count (spelling variants, numbers written out, synonyms)
 *   keys: key words for long answers, "a+b/c" = must contain a, and b or c (word starts)
 */
(function () {
  'use strict';
  var HT = window.HT;
  var V = HT.HistViz;
  var t = HT.t;
  function tk(key) { return t('l1_3.' + key); }
  function cityLabels() {
    var out = {};
    ['river', 'walls', 'gate', 'way', 'ziggurat', 'gardens', 'stele'].forEach(function (p) { out[p] = tk('parts.' + p + '.name'); });
    return out;
  }

  HT.registerNotes('1-3', {
    typing: {
      'port city': { alts: ['port town'] },
      'Euphrates River': { alts: ['Euphrates'] },
      'city to a kingdom': { keys: 'city+kingdom' },
      'King Sumuabum': { alts: ['Sumu-abum'] },
      'builder of the land': { keys: 'build+land' },
      'built temples': { keys: 'temple' },
      'improved irrigation systems': { keys: 'irrigat' },
      'rebuilt the 2 sets of walls around the city': { keys: 'wall' },
      'completely destroyed': { keys: 'complete+destroy' },
      '282 laws': { alts: ['282', 'two hundred eighty two laws', 'two hundred and eighty two laws', 'two hundred eighty two'] },
      '7-foot tall black monolith': { keys: 'black+monolith/stone/pillar/stele/rock' },
      'really big rock': { keys: 'big+rock/stone' },
      'public place': { keys: 'public' },
      'know the laws': { keys: 'know+law' },
      'equal': { alts: ['equivalent', 'proportional'] },
      'resolve disputes': { keys: 'resolv/settl/solv+disput' },
      'class': { alts: ['social class', 'status'] },
      '12': { alts: ['twelve'] },
      'festivals': { alts: ['holidays'] },
      'heliocentric': { alts: ['sun centered', 'sun-centered'] },
      '300': { alts: ['three hundred'] },
      'Statue of Liberty': { keys: 'liberty' },
      'speak different languages': { keys: 'different+language' },
      'etiology': { alts: ['aetiology'] },
      'source': { alts: ['origin'] },
      'cause': { alts: ['reason'] },
      '3 layers': { alts: ['3', 'three', 'three layers'] },
      'mud bricks': { keys: 'mud+brick' },
      'well protected': { keys: 'well+protect' },
      'main gate': { keys: 'main+gate' },
      'blue tiles': { keys: 'blue+tile' },
      'Egyptian Blue': { keys: 'egyptian+blue' },
      'lapis lazuli': { keys: 'lapis+laz' },
      'wealth': { alts: ['riches'] },
      'Adad': { alts: ['Hadad'] },
      'Mušḫuššu': { alts: ['Mushhushshu', 'Mushkhushshu', 'mush-khush-shu', 'Mushushu', 'Sirrush'] },
      'snake’s': { alts: ['snake'] },
      'lion’s': { alts: ['lion'] },
      'eagle’s': { alts: ['eagle'] },
      'Processional Way': { keys: 'processional' },
      'New Year': { keys: 'new+year' },
      'fall': { alts: ['autumn'] },
      'ancient world': { keys: 'ancient+world' },
      'lush forests': { keys: 'lush+forest' },
      'stepped': { alts: ['tiered', 'terraced'] },
      'archeological': { alts: ['archaeological'] },
      'dominant power': { keys: 'dominant+power' },
      'thousand': { alts: ['1000', 'one thousand'] },
      'Hittites sacked': { keys: 'hittite+sack' },
      'capturing': { alts: ['conquering', 'taking over'] },
      'stole': { alts: ['took', 'stolen'] },
      'attacks': { alts: ['invasions', 'raids'] },
      'stole Marduk': { keys: 'stole/steal/took+marduk' },
      'Ashur': { alts: ['Assur', 'Ashshur'] },
      'destroy Babylon': { keys: 'destroy' },
      'expand': { alts: ['grow'] },
      'cruel': { alts: ['brutal'] },
      'uprisings': { alts: ['rebellions', 'revolts', 'rebels'] },
      'rebelling': { alts: ['rebellion', 'revolting'] },
      'San Francisco': { alts: ['SF'] },
      'largest city': { keys: 'largest/biggest+city' },
      'Ishtar Gate': { keys: 'ishtar+gate' },
      '3rd layer': { alts: ['3rd', 'third', 'third layer'] },
      'Hanging Gardens': { keys: 'hanging+garden' },
      'plundering': { alts: ['looting', 'robbing'] },
      'Jews': { alts: ['Jewish people', 'Jewish'] },
      'oppressor': { alts: ['oppresser'] },
      'evil creature': { keys: 'evil' },
      'sieged': { alts: ['besieged', 'laid siege to'] },
      'wealthy': { alts: ['rich'] },
      'Mediterranean': { alts: ['Mediterranean Sea'] },
      'Persians': { alts: ['Persia', 'Persian Empire', 'Achaemenids'] },
      'King Cyrus': { alts: ['Cyrus'] },
      'Alexander the Great': { keys: 'alexander' },
      'rebuild': { alts: ['rebuilt', 'restore'] }
    },
    pages: [
      /* ---------------------------------------------------------------- page 1 */
      [
        { k: 'fig', render: function (host) {
          return V.renderSteleScale(host, {
            steleHeight: tk('slides.code.steleHeight'), personHeight: tk('slides.code.personHeight'),
            steleLabel: tk('slides.code.steleLabel'), personLabel: tk('slides.code.personLabel')
          });
        } },
        { k: 'part', text: 'Part I: Old Babylonian Empire (1894-1595 BC)' },
        { k: 'h', text: 'The Early Years', slide: 2 },
        { k: 'li', text: 'Babylon starts as a {port city|mountain fortress|desert oasis|island kingdom} along the {Euphrates River|Nile River|Tigris River|Indus River|#s2}' },
        { k: 'li', text: 'Babylon grows from a {city to a kingdom|kingdom to an empire|empire to a city|city to a province|#s4} when {King Sumuabum|King Hammurabi|King Cyrus|King Nebuchadnezzar|#s2} conquered the area around Babylon and established the first Babylonian dynasty.' },
        { k: 'h', text: 'The 1st Empire of Babylonia', slide: 4 },
        { k: 'li', text: '1792 BCE, {Hammurabi|Sumuabum|Nebuchadnezzar|Ashurbanipal} takes the throne from his father and begins an era of dominance for Babylon. He was nicknamed *bani matim* or “{builder of the land|keeper of the gates|lord of the rivers|father of the stars}” because of his building projects.' },
        { k: 'ol', n: 1, ind: 1, text: '{built temples|built the Hanging Gardens|built the Great Pyramid|#g:projects}' },
        { k: 'ol', n: 2, ind: 1, text: '{improved irrigation systems|built the Hanging Gardens|built the Great Pyramid|#g:projects}' },
        { k: 'ol', n: 3, ind: 1, text: '{rebuilt the 2 sets of walls around the city|built the Hanging Gardens|built the Great Pyramid|#g:projects}' },
        { k: 'h', text: 'Conquest of neighbors', slide: 4 },
        { k: 'li', text: 'The city-state {Elam|Mari|Larsa|Nineveh} tried to stir up trouble between {Babylon|Egypt|Persia|Jerusalem} and the neighboring {Larsa|Mari|Tyre|Elam}.' },
        { k: 'li', text: 'Hammurabi responded by {conquering|ignoring|befriending|paying} both of them, which turned Babylon into an {empire|outpost|island|ally}' },
        { k: 'li', text: 'Apparently, Hammurabi {completely destroyed|peacefully joined|carefully rebuilt|secretly protected|#s2} the city of Mari because he did not want its wealth and power to compete with Babylon’s.' },
        { k: 'li', text: 'The empire eventually unraveled, however, because Hammurabi did not like to {delegate|travel|fight|write}.' },
        { k: 'li', text: 'He did not set up a good {administrative|irrigation|calendar|writing} system, or chain of command. He always wanted to do everything his own way, so future kings had trouble taking care of his empire.' },
        { k: 'h', text: 'Hammurabi’s Code of Law', slide: 5 },
        { k: 'li', text: 'Hammurabi’s longest lasting and most important contribution by far is his legal code. The code consisted of {282 laws|12 laws|100 laws|1,000 laws|#s2} carved onto a {7-foot tall black monolith|small wet clay tablet|long papyrus scroll|50-foot golden wall}, or a {really big rock|very thin scroll|small clay pot|tall wooden door|#s3}' },
        { k: 'li', text: 'The pillar would have been displayed in a {public place|secret vault|royal bedroom|hidden tomb|#s2} so everyone would be aware of the laws.' },
        { k: 'h', text: 'Major takeaways of the Code of Hammurabi:', slide: 5 },
        { k: 'ol', n: 1, text: 'Everyone should {know the laws|fear the king|pay their taxes|obey the priests} They are written for everyone to see.' }
      ],

      /* ---------------------------------------------------------------- page 2 */
      [
        { k: 'fig', render: function (host) {
          return V.renderSkyWheel(host, { months: tk('slides.astronomy.months'), centerLabel: tk('slides.astronomy.centerLabel'), initial: 0 });
        } },
        { k: 'ol', n: 2, text: 'The {punishments|rewards|taxes|prayers} are {equal|unrelated|opposite|secret} to the crimes committed. Violence is punished with violence. Failing to pay is punished by requiring more payment.' },
        { k: 'ol', n: 3, text: 'It created a system to {resolve disputes|collect taxes|train soldiers|track stars|#s2}, with very specific laws for very specific situations (which is why there are 282).' },
        { k: 'ol', n: 4, text: 'You are {innocent|guilty|noble|forgiven} until proven {guilty|innocent|wealthy|royal} by the {accuser|police|king|priest}. There is no police force to investigate on behalf of the accuser like today.' },
        { k: 'ol', n: 5, text: 'The punishment’s {severity|color|location|timing} was based on {class|age|height|religion}. People of lower classes receive harsher punishments for the same crime and for committing crimes against a person of a higher status.' },
        { k: 'part', text: 'Part II: Babylonian Monuments and Achievements' },
        { k: 'h', text: 'Babylonian Science & Astronomy', slide: 6 },
        { k: 'li', text: 'Babylonians also used a lunisolar calendar and improved upon Sumerian astronomy. They “divided” the sky into {12|4|7|100} equal sections and mapped out the {constellations|rivers|temples|volcanoes} locations. By observing which constellations were visible, they could track {festivals|armies|taxes|elections} and seasons.' },
        { k: 'li', text: 'Babylonian priests made extensive records and charts about the movement of planets like {Jupiter|Neptune|Uranus|Pluto}, which they associated with the king of their gods, {Marduk|Ashur|Adad|Tiamat} so they could predict their movement. This is slightly *different* from European astronomers around the 15^th^ century who did complex calculations using geometry and the {heliocentric|lunisolar|Sumerian|flat-earth} model. Babylonians just made tables.' },
        { k: 'h', text: 'Etemenanki', slide: 7 },
        { k: 'li', text: 'Etemenanki was a massive {ziggurat|library|city wall|harbor} to worship {Marduk|Ashur|Ishtar|Adad}. It was rebuilt and restored by King {Nebuchadnezzar|Hammurabi|Sennacherib|Cyrus} II to help showcase Babylon’s power under his reign.' },
        { k: 'li', text: 'It was about {300|30|3,000|50} ft tall, making it almost the same height as the {Statue of Liberty|Eiffel Tower|Great Pyramid|Empire State Building} (305 ft), if you count the pedestal and the flame.' },
        { k: 'li', text: 'Etemenanki is the {inspiration|opposite|rival|tomb} for the giant tower referred to as the “{Tower|Gate|Garden|Wall} of {Babel|Marduk|Ishtar|Nineveh}” in the {Hebrew|Greek|Egyptian|Persian} Bible aka {Torah|Iliad|Odyssey|Gilgamesh}.' },
        { k: 'li', text: 'This story explains why people around the world {speak different languages|worship different gods|build tall towers|eat different foods|#s3}. This is an example of an {etiology|epic|almanac|inscription}: a story that explains the {source|ending|price|#g:source} or {cause|ending|price|#g:source} of something.' }
      ],

      /* ---------------------------------------------------------------- page 3 */
      [
        { k: 'fig', render: function (host) { return V.renderReliefInspector(host, { mode: 'dragon' }); } },
        { k: 'h', text: 'Walls of Babylon', slide: 8 },
        { k: 'li', text: 'Babylon had {3 layers|2 layers|7 layers|10 layers|#s2} of walls. The walls were made of {mud bricks|white marble|cut granite|wooden logs|#s2} and were extremely {thick|thin|short|#g:size} and {tall|thin|short|#g:size}. It was almost impossible to scale the city’s walls, so it was very {well protected|easily invaded|rarely visited|poorly defended|#s2}.' },
        { k: 'li', text: 'These walls were wide enough for two {chariots|elephants|ships|trains} to drive side-by-side on the top. The walls were also excellent for stationing {archers|farmers|priests|merchants} for defense.' },
        { k: 'h', text: 'Ishtar Gate', slide: 8 },
        { k: 'li', text: 'The Ishtar Gate was the {main gate|back door|secret tunnel|royal tomb|#s2} to the city of Babylon' },
        { k: 'li', text: 'It was covered in {blue tiles|gold leaf|red paint|white marble|#s2} made using a copper-glazing technique called faience or “{Egyptian Blue|Persian Green|Royal Purple|Greek Gold|#s2},” since the Egyptians used this technique.' },
        { k: 'li', text: '{Blue|Green|Brown|White} was an uncommon color to find naturally, so this would have been extremely impressive to an outsider.' },
        { k: 'li', text: 'The blue color might be meant to imitate the precious blue stone {lapis lazuli|black basalt|green jade|red granite|#s2}, so it symbolizes the extreme {wealth|poverty|weakness|#g:riches} and {prosperity|poverty|weakness|#g:riches} of the city.' },
        { k: 'li', text: 'The Ishtar Gate is covered in {reliefs|paintings|carpets|statues} of bulls and dragons. A relief is a form of {sculpture|music|writing|dance} where the design is {raised|erased|painted|hidden} out from a flat background.' },
        { k: 'li', text: 'The {bull|lion|eagle|snake} represented the god {Adad|Marduk|Ashur|Tiamat}, a Babylonian {rain|sun|harvest|#g:weather} and {storm|sun|harvest|#g:weather} god, similar to Enlil.' },
        { k: 'li', text: 'The “dragon” was a legendary creature named {Mušḫuššu|Lamassu|Tiamat|Gilgamesh} (“mush-khush-shu”) which represented the god {Marduk|Adad|Ashur|Enlil}. It helped him defeat the monster {Tiamat|Humbaba|Ashur|Adad} in the creation myth.' },
        { k: 'li', text: 'It had a horned {snake’s|bull’s|lion’s|goat’s} head, a scaly body, {lion’s|eagle’s|horse’s|frog’s} forelegs, an {eagle’s|owl’s|elephant’s|ox’s} hind legs, and stinger on the tail.' },
        { k: 'h', text: 'Processional Way', slide: 9 },
        { k: 'li', text: 'Once inside the Ishtar Gate, you would be on {Processional Way|Royal Road|Silk Road|Hanging Gardens|#s2}, a very wide central street which was used for the Babylonian {New Year|Harvest Moon|Winter Solstice|Victory Day|#s2} festival, known as {Akitu|Etemenanki|Tiamat|Ashur}.' },
        { k: 'li', text: 'Statues of the gods, especially {Marduk|Tiamat|Hammurabi|#g:gods} and {Ishtar|Tiamat|Hammurabi|#g:gods}, were carried in a parade from temple to temple.' }
      ],

      /* ---------------------------------------------------------------- page 4 */
      [
        { k: 'fig', render: function (host) {
          return V.renderChainPump(host, {
            waterLabel: tk('slides.akitu_gardens.waterLabel'), pumpLabel: tk('slides.akitu_gardens.pumpLabel'),
            terraceLabel: tk('slides.akitu_gardens.terraceLabel'), running: true
          });
        } },
        { k: 'li', text: 'Akitu happened around the time of the spring {equinox|eclipse|harvest|solstice} in March. It marked a new calendar year, but also a new agricultural year.' },
        { k: 'li', text: '{Spring|Winter|Summer|Fall} is when the {planting|harvest|hunting|fishing} season begins, so the Akitu festivities also involved planting crops and hoping for a bountiful {harvest|flood|battle|drought} later in {fall|spring|winter|March}.' },
        { k: 'h', text: 'The Hanging Gardens', slide: 9 },
        { k: 'li', text: 'One of the 7 {wonders|kingdoms|rivers|laws} of the {ancient world|modern world|Nile valley|Roman Empire}!' },
        { k: 'li', text: 'Said to have been built by King {Nebuchadnezzar|Hammurabi|Cyrus|Ashurbanipal} II as a gift to his foreign wife, who missed the {lush forests|dry deserts|icy mountains|busy markets|#s2} and {greenery|deserts|glaciers|volcanoes} of her homeland.' },
        { k: 'li', text: 'She was a Mede (Persian) so she was most likely from modern day {Iran|Egypt|Greece|Turkey}.' },
        { k: 'li', text: 'The gardens didn’t actually hang; they would have been built on terraces of a {stepped|round|floating|flat} building like a {ziggurat|tent|lighthouse|bridge}.' },
        { k: 'li', text: 'In theory, a {irrigation|writing|calendar|postal} system could have been used to bring water up the steps.' },
        { k: 'li', text: 'We are unsure if they actually existed. Our earliest sources are from early {Greek|Chinese|Egyptian|Babylonian} historians, but we have no strong {archeological|astronomical|musical|medical} evidence and no {contemporary|Greek|future|imaginary} records from the original time period. The actual hanging gardens might have been in a city called {Nineveh|Jerusalem|Mari|Tyre}.' },
        { k: 'part', text: 'Part III: Invaders and Neo-Babylonian Empire (626 – 539 BC)' },
        { k: 'h', text: 'Hittites and Kassites', slide: 10 },
        { k: 'li', text: 'The period after Hammurabi’s death marks the low-point of Babylonian history. Instead of being the {dominant power|weakest city|smallest village|newest colony|#s2} in Mesopotamia that it used to be, Babylonia was controlled by outside aggressors for nearly a {thousand|hundred|million|dozen} years:' },
        { k: 'sub', text: 'The {Hittites|Kassites|Assyrians|Persians} (1595 BC)' },
        { k: 'sub', text: 'The {Kassites|Hittites|Assyrians|Persians} (1595 - 1155 BC)' },
        { k: 'sub', text: 'The {Assyrians|Hittites|Kassites|Persians} (1155 – 627 BC )' },
        { k: 'li', text: 'First, the {Hittites sacked|Kassites sacked|Persians rebuilt|Assyrians founded|#s2} Babylon in 1595 BCE. Sacking a city means {capturing|cleaning|abandoning|protecting} a city and plundering (robbing) it.' },
        { k: 'li', text: 'However, the Hittites did not stay in Babylon and add it to their empire. Instead, they just {stole|built|painted|buried} the {statue|crown|library|chariot} of Marduk and then went back home. They finally returned him 250 years later.' }
      ],

      /* ---------------------------------------------------------------- page 5 */
      [
        { k: 'fig', render: function (host) { return V.renderGeoMap(host, { labels: tk('mapLabels'), route: 'assyrians' }); } },
        { k: 'li', text: 'Fun Fact: Unlike Akkadian, which is a {Semitic|Indo-European|Chinese|Egyptian} language, the Hittite language is in the {Indo-European|Semitic|Sino-Tibetan|Afro-Asiatic} language family. {English|Chinese|Arabic|Japanese} is also in this family.' },
        { k: 'li', text: 'After the Hittites sacked the city and left, Babylon was in a weakened state.' },
        { k: 'li', text: 'The {Kassites|Hittites|Persians|Greeks}, a group of people from the {Zagros|Alps|Andes|Rocky} Mountains, took advantage of this by waltzing in and taking control of Babylon for over 400 years!' },
        { k: 'h', text: 'Assyrians', slide: 10 },
        { k: 'li', text: 'As the Kassites struggled to maintain control over Babylon due to {internal|weather|spelling|fashion} issues and {attacks|gifts|letters|visits} from neighbors, a new player stepped in: the {Assyrians|Hittites|Persians|Egyptians}.' },
        { k: 'li', text: 'They were great warriors and started taking over the Mesopotamian region and what is now Turkey.' },
        { k: 'li', text: 'In 1225 BC, the Assyrians conquered Babylon and {stole Marduk|freed Hammurabi|built Etemenanki|crowned Cyrus} again, just like the Hittites.' },
        { k: 'li', text: 'The Assyrians tried to make their god {Ashur|Zeus|Ra|Tiamat} more important than Marduk by replacing Marduk in the New Year Festival and in his myths.' },
        { k: 'li', text: 'Fast forward 500 years! Life goes on under Assyrian rule until a crazy Assyrian king named {Sennacherib|Ashurbanipal|Hammurabi|Cyrus} decided to {destroy Babylon|rebuild Babylon|protect Babylon|leave Babylon}. He burned the city, flooded it, and stole the statue of Marduk (again). He wanted to {punish|reward|thank|rebuild} Babylon because his {son|horse|teacher|wife} died in a Babylonian uprising.' },
        { k: 'li', text: 'He might have built the *actual* Hanging Gardens in his new capital city of {Nineveh|Babylon|Jerusalem|Larsa}.' },
        { k: 'li', text: 'His other sons might have killed him for disrespecting Marduk.' },
        { k: 'li', text: 'Ashurbanipal, the {scholar|shepherd|pirate|farmer} king, was the last powerful king of the Assyrian empire, and helped it {expand|shrink|collapse|relocate} to its largest extent.' },
        { k: 'li', text: 'He was highly {educated|illiterate|lazy|#g:learned} and {literate|illiterate|lazy|#g:learned}. This was rare for a Mesopotamian king, as they usually just relied on scribes.' },
        { k: 'li', text: 'He created a huge {library|army|garden|zoo} We have discovered 30,000 tablets belonging to it.' },
        { k: 'li', text: 'Despite being an intellectual, he is also remembered for being extremely {cruel|kind|shy|funny}, especially towards {uprisings|scribes|children|visitors}. The excessive violence and torture discouraged people from {rebelling|reading|farming|praying}. He was a strong ruler, but also a jerk.' },
        { k: 'li', text: 'There is a 15-foot statue of him at the Civic Center of {San Francisco|New York|Los Angeles|Chicago}.' }
      ],

      /* ---------------------------------------------------------------- page 6 */
      [
        { k: 'fig', render: function (host) { return V.renderBabylonCity(host, { labels: cityLabels(), animateProcession: true }); } },
        { k: 'h', text: 'Neo-Babylonian Empire', slide: 11 },
        { k: 'li', text: 'After the Assyrian Empire had fizzles out, {Nebuchadnezzar|Hammurabi|Sennacherib|Alexander} II rises to power in Babylon and brings in Babylon’s {golden|dark|stone|ice} Age.' },
        { k: 'li', text: 'He made Babylon the {largest city|smallest town|poorest city|quietest village} in the world at the time and created lots of architectural projects: the {Ishtar Gate|Great Pyramid|Parthenon|#g:landmarks}, the {3rd layer|1st layer|10th layer|only layer} of walls, the {Processional Way|Great Pyramid|Parthenon|#g:landmarks}, {Etemenanki|Stonehenge|Petra|Persepolis}, and supposedly the {Hanging Gardens|Great Wall|Lighthouse of Alexandria|Colosseum}.' },
        { k: 'li', text: 'All of these construction projects were expensive! He got the money to build these by {plundering|protecting|praising|visiting} (robbing) the city of {Jerusalem|Athens|Nineveh|Mari} and {enslaving|teaching|feeding|hiring} thousands of {Jews|Greeks|Romans|Egyptians} living there.' },
        { k: 'li', text: 'This is why the Hebrew {Bible|calendar|alphabet|army} treats Nebuchadnezzar as if he is an {oppressor|angel|ally|artist} and an {evil creature|honest friend|obedient servant|ancient prophet} (he was punished to go insane, crawl on the ground, and eat grass for 7 years.)' },
        { k: 'li', text: 'He also crushed other nearby kingdoms in the {Levant|Zagros|Nile|Sahara} area (eastern Mediterranean). Notably, he {sieged|ignored|helped|visited} one kingdom (Tyre) for 13 years until it finally collapsed.' },
        { k: 'li', text: 'Although Jerusalem was not a strong military power, it was {wealthy|poor|empty|tiny} and the Levant was a key location in {trade|racing|hiking|parade} routes between Mesopotamia, the {Mediterranean|Pacific|Arctic|Antarctic}, and {Egypt|China|Japan|Britain}.' },
        { k: 'h', text: 'Decline and Fall', slide: 11 },
        { k: 'li', text: 'The Neo-Babylonian Empire fell to the {Persians|Greeks|Egyptians|Hittites} (aka Achaemenid Empire) led by {King Cyrus|King Hammurabi|King Sennacherib|King Alexander} the Great.' },
        { k: 'li', text: '200 years later, {Alexander the Great|Cyrus the Great|Julius Caesar|Hammurabi} conquered Babylon and loved it. He tried to {rebuild|destroy|flood|sell} it so that he could make it his capital, but his plans fell through when he died there. His body was then moved to {Egypt|Greece|Persia|Babylon} to be buried.' }
      ]
    ]
  });
})();
