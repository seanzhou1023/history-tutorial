/* Lesson 1.3 — Babylon: Law, Wonders & Empires (English). Mirrors i18n.zh.js. */
HT.i18n.add('en', {
  l1_3: {
    parts: {
      river: { name: 'Euphrates River', desc: 'Babylon began as a port city along this river — water for farms, mud for bricks, and boats for trade.' },
      walls: { name: 'Triple Mud-Brick Walls', desc: 'Three thick, towering layers of mud-brick walls — wide enough for two chariots side-by-side and lined with archers.' },
      gate: { name: 'Ishtar Gate', desc: 'Main entrance clad in copper-glazed “Egyptian Blue” tiles imitating precious lapis lazuli, with raised bull and dragon reliefs.' },
      way: { name: 'Processional Way', desc: 'A grand central avenue inside the Ishtar Gate where statues of Marduk and Ishtar paraded during the Akitu New Year festival.' },
      ziggurat: { name: 'Etemenanki', desc: 'A 300-foot stepped ziggurat honoring Marduk — restored by Nebuchadnezzar II and the inspiration for the Tower of Babel.' },
      gardens: { name: 'Hanging Gardens', desc: 'One of the Seven Wonders of the Ancient World — terraced greenery irrigated uphill, though historians still debate where they stood.' },
      stele: { name: 'Hammurabi’s Stele', desc: 'A 7-foot black stone monolith displaying 282 carved laws in public so everyone knew the rules.' }
    },
    mapLabels: {
      mediterranean: 'Mediterranean',
      gulf: 'Persian Gulf',
      euphrates: 'Euphrates & Tigris',
      babylon: 'Babylon',
      larsa: 'Larsa',
      elam: 'Elam',
      mari: 'Mari',
      hittites: 'Hittites',
      zagros: 'Zagros Mts',
      nineveh: 'Nineveh (Assyria)',
      levant: 'Levant (Jerusalem & Tyre)',
      persia: 'Persia',
      egypt: 'Egypt'
    },
    timeline: {
      axisNote: 'Earlier (larger BCE numbers)  ───────────  Later (closer to year 0) →',
      eras: [
        { id: 'old', title: 'Old Babylonian', years: '1894–1595 BCE' },
        { id: 'invaders', title: 'Age of Invaders', years: '1595–626 BCE' },
        { id: 'neo', title: 'Neo-Babylonian', years: '626–539 BCE' },
        { id: 'fall', title: 'Persia & Alexander', years: '539–323 BCE' }
      ],
      milestones: [
        { year: '1894 BCE', label: '1st Dynasty', era: 'old', note: 'King Sumuabum conquers nearby towns and turns Babylon from a port city into a kingdom.' },
        { year: '1792 BCE', label: 'Hammurabi', era: 'old', note: 'Hammurabi takes the throne, builds temples, irrigation and walls, conquers rivals, and carves his 282-law Code.' },
        { year: '1595 BCE', label: 'Hittites & Kassites', era: 'invaders', note: 'Hittites sack Babylon and steal Marduk’s statue; Kassites from the Zagros Mountains rule for over 400 years.' },
        { year: '1225 BCE', label: 'Assyria', era: 'invaders', note: 'Assyrian warriors conquer Babylon, steal Marduk again, and try to place their god Ashur above him.' },
        { year: '689 BCE', label: 'Sennacherib', era: 'invaders', note: 'Enraged by his son’s death in an uprising, Assyrian king Sennacherib burns and floods Babylon; later scholar-king Ashurbanipal builds his 30,000-tablet library.' },
        { year: '605 BCE', label: 'Nebuchadnezzar II', era: 'neo', note: 'Babylon’s Golden Age: largest city in the world, Ishtar Gate, 3rd wall layer, Etemenanki — funded by plundering Jerusalem and Levant trade hubs.' },
        { year: '539 BCE', label: 'Cyrus the Great', era: 'fall', note: 'The Neo-Babylonian Empire falls to the Persian (Achaemenid) Empire led by King Cyrus the Great.' },
        { year: '323 BCE', label: 'Alexander', era: 'fall', note: '200 years later, Alexander the Great conquers and loves Babylon, plans to rebuild it as his capital, dies there, and is buried in Egypt.' }
      ]
    },
    slides: {
      intro: {
        kicker: 'Lesson 1.3 · Overview',
        title: 'Welcome to Ancient Babylon',
        body: 'Nearly **4,000 years ago**, a small river port in Mesopotamia grew into one of the most famous cities in world history: **Babylon**.\n\nAcross more than **1,500 years**, Babylon gave the world written laws carved in stone, star tables, dazzling blue gates, legendary gardens, and dramatic rises and falls.\n\nPress **Animate Story** to preview the city before we explore each chapter step by step.',
        try: 'Animate the city story or replay the draw-in',
        animateBtn: 'Animate Story',
        steps: [
          { part: 'river', badge: 'Origins', text: 'Babylon started as a bustling port city on the **Euphrates River**.' },
          { part: 'stele', badge: '1792 BCE', text: '**Hammurabi** built the Old Babylonian Empire and carved **282 laws** on a public black stone pillar.' },
          { part: 'ziggurat', badge: 'Wonders', text: 'Babylonian priests charted the sky and rebuilt **Etemenanki**, a 300-foot ziggurat that inspired the Tower of Babel.' },
          { part: 'gate', badge: 'Golden Age', text: 'Under **Nebuchadnezzar II**, Babylon shone with three layers of walls, the blue **Ishtar Gate**, and the legendary **Hanging Gardens**.' }
        ]
      },
      prep: {
        kicker: 'Quick Prep · Zero-Background Guide',
        title: 'Reading Ancient Time & Territory',
        body: 'New to ancient history? Two simple tools unlock the whole story:\n\n- **BCE (Before Common Era)** counts **downward** toward year 0 — just like negative numbers. So `1792 BCE` is *earlier* than `539 BCE`.\n- **Scale of power:** Babylon started as a **port city** along the [[euphrates|Euphrates River]], grew into a **kingdom** when **King Sumuabum** conquered nearby land (`1894 BCE`), and later expanded into an **empire** ruling many peoples.\n\nTap the three growth stages on the map, then check your BCE countdown skill below.',
        try: 'Switch City → Kingdom → Empire & test BCE dates',
        scaleTitle: 'How Babylon grew along the Euphrates',
        stages: [
          { id: 'city', label: '1 · Port City', badge: 'Early Years', text: 'A single trading port on the **Euphrates River** — ships, mud-brick houses, and fertile river soil.' },
          { id: 'kingdom', label: '2 · Kingdom (Sumuabum)', badge: '1894 BCE', text: '**King Sumuabum** conquered the territory around Babylon and founded the **First Babylonian Dynasty**.' },
          { id: 'empire', label: '3 · Empire (Hammurabi)', badge: '1792–1750 BCE', text: 'Under **Hammurabi**, Babylon conquered rival city-states across Mesopotamia to become an **empire**.' }
        ],
        bceTitle: 'BCE Countdown Check',
        bceNodes: [
          { yr: '1894 BCE', lbl: 'First Dynasty' },
          { yr: '1792 BCE', lbl: 'Hammurabi' },
          { yr: '539 BCE', lbl: 'Falls to Persia' },
          { yr: 'Year 0', lbl: 'BCE → CE' }
        ],
        bceQ: 'Which happened **earlier** in history: `1792 BCE` or `539 BCE`?',
        bceOpts: ['`1792 BCE` (Hammurabi)', '`539 BCE` (Persian conquest)'],
        bceRight: 'Exactly! Larger BCE numbers are further back in time — 1792 BCE was more than 1,200 years before 539 BCE.',
        bceWrong: 'Remember: BCE counts *down* toward year 0, so the larger number (`1792 BCE`) came earlier.'
      },
      city_tour: {
        kicker: 'The Big Picture',
        title: 'A Guided Tour of Babylon',
        body: 'Before diving into rulers and dates, let’s walk through **seven iconic landmarks** that define Babylon’s story:\n\n- **City & Defense:** the [[river|Euphrates River]], [[walls|Triple Mud-Brick Walls]], and [[gate|Ishtar Gate]].\n- **Law, Faith & Wonders:** [[stele|Hammurabi’s Stele]], [[ziggurat|Etemenanki]], [[way|Processional Way]], and the [[gardens|Hanging Gardens]].\n\nWatch the automatic guided tour, step through manually, or tap any landmark on the panorama.',
        try: 'Explore all 7 landmarks on the map',
        defenseBtn: 'City & Defense',
        wonderBtn: 'Law & Wonders',
        explored: 'Explored {{n}} / {{total}}',
        allDone: 'Nice! You’ve toured every major landmark of Babylon!'
      },
      hammurabi: {
        kicker: 'Part I · Old Babylonian Empire (1894–1595 BCE)',
        title: 'Hammurabi: Builder & Conqueror',
        body: 'In `1792 BCE`, **Hammurabi** took the throne from his father and launched Babylon’s first era of dominance. People nicknamed him *bani matim* — **“builder of the land”** — because he:\n\n- Built temples\n- Improved irrigation systems\n- Rebuilt the **2 sets of walls** around [[babylon|Babylon]]\n\nWhen [[elam|Elam]] tried to stir up trouble between Babylon and [[larsa|Larsa]], Hammurabi conquered **both**, turning Babylon into an empire — and completely destroyed wealthy [[mari|Mari]] so it could never rival Babylon.\n\nYet the empire unraveled after his death because Hammurabi **refused to delegate** and never built a strong administrative chain of command.',
        try: 'Step through Hammurabi’s campaigns & answer the check',
        chapterTitle: 'Follow Hammurabi’s rise (1792–1750 BCE)',
        chapters: [
          { id: 'builder', label: '1 · Builder', badge: 'bani matim', text: 'Hammurabi built **temples**, upgraded **irrigation systems**, and rebuilt **two rings of city walls** around Babylon.' },
          { id: 'elam', label: '2 · Elam & Larsa', badge: 'Conquest', text: '**Elam** stirred up conflict between Babylon and neighboring **Larsa**. Hammurabi answered by **conquering both**, creating an empire!' },
          { id: 'mari', label: '3 · Rival Mari', badge: 'Destroyed', text: 'Hammurabi **completely destroyed Mari** because he refused to let its wealth and trade power compete with Babylon.' },
          { id: 'unravel', label: '4 · Unraveling', badge: 'No Delegation', text: 'Hammurabi wanted to manage everything himself. Without a proper **administrative system** or chain of command, later kings struggled to hold the empire together.' }
        ],
        qTitle: 'Quick check: Why did the empire unravel?',
        qPrompt: 'Why did future Babylonian kings struggle to maintain Hammurabi’s empire?',
        qOpts: [
          'The Euphrates River completely dried up.',
          'Hammurabi hated delegating and never built a strong administrative system.',
          'Babylon never built walls around the city.'
        ],
        qRight: 'Spot on! Because Hammurabi insisted on doing everything his own way without a chain of command, later kings couldn’t manage the huge territory.',
        qWrong: 'Not quite — think about how Hammurabi managed (or didn’t delegate) day-to-day government.'
      },
      code: {
        kicker: 'Part I · Law & Society',
        title: 'Hammurabi’s Code: 282 Laws in Stone',
        body: 'Hammurabi’s most lasting contribution wasn’t a battle — it was his **Code of Law**: **282 specific laws** carved onto a **7-foot (225 cm) black stone monolith** displayed in a **public place**.\n\nIts **five major takeaways** shaped legal thinking for millennia — yet it was very different from modern equality under the law.\n\nInspect all five takeaways, then **step into the Babylonian judge’s seat** to see how social class changed a verdict!',
        try: 'Click the 5 takeaways & judge a Babylonian case',
        steleHeight: '225 cm (~7 ft)',
        personHeight: '180 cm (~5\'11")',
        steleLabel: '282 Carved Laws',
        personLabel: 'Babylonian Citizen',
        takeawaysTitle: '5 Major Takeaways of the Code',
        takeaways: [
          { short: '1 · Public Law', text: '**Everyone should know the laws.** Carving them on a giant pillar in public meant rules weren’t secret.' },
          { short: '2 · Equal Punishment', text: '**Punishments match the crime** (“an eye for an eye”): violence is answered with violence; unpaid debt requires paying *more*.' },
          { short: '3 · Dispute System', text: '**Resolving specific disputes:** 282 detailed rules covered exact everyday situations — farming, trade, contracts, and family.' },
          { short: '4 · Burden of Proof', text: '**Innocent until proven guilty by the accuser.** There was **no police force** to investigate on behalf of the accuser like today.' },
          { short: '5 · Class Matters', text: '**Severity depended on social class.** Lower classes faced harsher penalties for the same crime — and especially for harming someone of higher status.' }
        ],
        judgeTitle: '⚖️ You Be the Babylonian Judge',
        judgeHint: 'Pick a case and the victim’s social class to see how Hammurabi’s Code ruled:',
        caseLabel: 'Case:',
        classLabel: 'Victim’s status:',
        cases: [
          { id: 'injury', label: 'Broken bone / injury' },
          { id: 'debt', label: 'Failing to pay a debt' },
          { id: 'accuse', label: 'Accusation with no proof' }
        ],
        classes: [
          { id: 'noble', label: 'Upper class' },
          { id: 'lower', label: 'Lower class' }
        ],
        verdicts: {
          injury_noble: { rule: 'Direct physical retaliation (“eye for an eye, bone for a bone”).', note: 'Takeaways #2 & #5: Violence against an equal or higher-status person brought equal physical punishment.' },
          injury_lower: { rule: 'A silver fine instead of physical retaliation.', note: 'Takeaway #5: Punishments were based on class — harming a lower-status person carried a lighter penalty than harming a noble.' },
          debt_noble: { rule: 'Must repay the debt plus extra penalty payment (or bonded labor).', note: 'Takeaway #2: Failing to pay wasn’t answered with violence — it was punished by requiring **more payment**.' },
          debt_lower: { rule: 'Must repay with additional payment; failure could cost property or freedom.', note: 'Takeaways #2 & #3: Specific commercial laws resolved unpaid debts by requiring heavier repayment.' },
          accuse_noble: { rule: 'Dismissed — the accuser must prove guilt without a police force!', note: 'Takeaway #4: You were innocent until proven guilty by the accuser. False serious accusations could even punish the accuser.' },
          accuse_lower: { rule: 'Dismissed — no police force investigated for the accuser.', note: 'Takeaway #4: Even across classes, the burden of proof rested on the accuser presenting evidence or witnesses.' }
        }
      },
      astronomy: {
        kicker: 'Part II · Babylonian Science & Astronomy',
        title: 'Stars, Tables & the God Marduk',
        body: 'Babylonians improved on Sumerian astronomy using a **lunisolar calendar** (tracking both the moon and the sun).\n\n- They divided the sky into **12 equal sections** and mapped **constellations** to time **festivals** and farming seasons.\n- Priests kept meticulous charts of planets like **Jupiter**, which they linked to **Marduk** (king of their gods), so they could predict its motion.\n\nUnlike ~15th-century European astronomers who used geometry and the **heliocentric** (sun-centered) model, Babylonians predicted planetary motion purely with **mathematical tables**.',
        try: 'Click sky sections to track Jupiter & compare models',
        wheelTitle: '12-Section Babylonian Sky Wheel (Jupiter = Marduk)',
        centerLabel: '12 Sky Zones',
        months: ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'],
        monthInfo: [
          'Section I (Spring): Vernal equinox — Akitu New Year & planting season begins!',
          'Section II (Late Spring): Barley fields grow as constellations rise before dawn.',
          'Section III (Early Summer): Priests log Jupiter’s brightening in clay star tables.',
          'Section IV (Midsummer): Longest days — river water carefully channeled through canals.',
          'Section V (Late Summer): Summer constellations guide temple rituals.',
          'Section VI (Early Fall): Harvest preparations begin across the Euphrates valley.',
          'Section VII (Autumn Equinox): Fall harvest — checking the lunisolar calendar drift.',
          'Section VIII (Late Fall): Priests compare Jupiter’s speed against prior years’ tables.',
          'Section IX (Early Winter): Cooler nights give razor-sharp skies for ziggurat observers.',
          'Section X (Midwinter): Winter constellations peak overhead at midnight.',
          'Section XI (Late Winter): Occasional leap month added so the lunar year matches the sun.',
          'Section XII (Pre-Spring): Final lunar month before the spring equinox restarts the cycle.'
        ],
        compareTitle: 'How did Babylon predict planets?',
        models: [
          { id: 'babylon', label: 'Babylonian Tables', text: '**Pure observation & tables:** Priests recorded centuries of nightly positions on clay tablets and used arithmetic tables to predict when **Jupiter (Marduk)** would speed up or slow down.' },
          { id: 'europe', label: '15th-c. Europe', text: '**Geometry & Heliocentric Model:** Centuries later, European astronomers modeled planets orbiting the Sun using geometric orbits rather than arithmetic tables alone.' }
        ],
        qPrompt: 'Which planet did Babylonian priests associate with **Marduk**, king of their gods?',
        qOpts: ['Mars', 'Jupiter', 'Venus'],
        qRight: 'Correct! Priests carefully recorded Jupiter’s movement in tables because they linked it to Marduk.',
        qWrong: 'Try again — Marduk was linked to the largest planet in our solar system.'
      },
      etemenanki: {
        kicker: 'Part II · Monuments & Myths',
        title: 'Etemenanki & the Tower of Babel',
        body: 'Rising above Babylon stood [[ziggurat|Etemenanki]] — a colossal stepped **ziggurat** built to worship **Marduk** and restored by **King Nebuchadnezzar II** to showcase Babylon’s power.\n\n- At roughly **300 feet tall**, it nearly matched the **Statue of Liberty** (`305 ft` including pedestal and flame)!\n- It inspired the famous **“Tower of Babel”** in the **Hebrew Bible (Torah)**.\n- That story explains why people around the world speak **different languages** — a classic **etiology** (a story explaining the *source or cause* of something).',
        try: 'Zoom onto Etemenanki, compare heights & flip the cards',
        heightTitle: 'How tall was Etemenanki?',
        unit: 'ft',
        houseVal: '~20 ft',
        houseLabel: 'Mud-brick house',
        zigVal: '~300 ft',
        zigLabel: 'Etemenanki',
        libVal: '305 ft',
        libLabel: 'Statue of Liberty',
        cardsTitle: 'Flip to unpack two key ideas',
        cards: [
          { front: 'Ziggurat', gloss: 'Etemenanki', back: 'A massive stepped temple platform built of mud bricks with a shrine at the top — Etemenanki honored Babylon’s chief god **Marduk**.' },
          { front: 'Etiology', gloss: 'Tower of Babel', back: 'A story that explains the **source or cause** of something. The Tower of Babel story explains why humans speak **different languages**.' }
        ]
      },
      walls_gate: {
        kicker: 'Part II · Architecture & Art',
        title: 'Triple Walls & the Blue Ishtar Gate',
        body: 'Approaching Babylon felt overwhelming:\n\n- **Walls of Babylon:** **3 layers** of towering mud-brick [[walls|walls]] — so wide that **two chariots** could drive side-by-side along the top, with room for **archers**.\n- **Ishtar Gate:** The city’s [[gate|main gate]], shimmering in copper-glazed blue tiles called **faience** or **“Egyptian Blue.”** Because blue was rare in nature, it imitated precious **lapis lazuli**, broadcasting extreme wealth.\n- **Raised Reliefs:** Sculptures raised from a flat wall showing the **Bull of Adad** (rain & storm god) and **Mušḫuššu**, the dragon of **Marduk** who helped defeat the monster **Tiamat**.',
        try: 'Switch views & tap all 5 parts of the Mušḫuššu dragon',
        inspectTitle: 'Inspect Babylon’s defenses & glazed reliefs',
        modes: [
          { id: 'dragon', label: '🐉 Dragon Mušḫuššu', note: 'Tap all 5 mythical creature parts on **Mušḫuššu** (“mush-khush-shu”), sacred dragon of **Marduk**!' },
          { id: 'bull', label: '🐂 Bull of Adad', note: 'The raised golden **bull relief** represented **Adad**, the Babylonian **rain and storm god** (similar to Sumerian Enlil).' },
          { id: 'walls', label: '🧱 Triple Walls', note: '**3 layers** of thick mud-brick walls — almost impossible to scale, wide enough for **2 chariots side-by-side**, and ideal for defending **archers**.' }
        ],
        wallLabels: { chariots: '2 Chariots Wide', archers: 'Archers', layer1: 'Outer wall', layer2: 'Main wall', layer3: 'Inner wall' },
        bullLabel: 'Bull of Adad (Rain & Storm)',
        dragonParts: {
          head: { name: 'Horned snake’s head', desc: 'A sleek horned serpent head with a forked tongue — watching over the gate.' },
          body: { name: 'Scaly body', desc: 'Covered in serpent scales raised in glazed brick **relief** against Egyptian Blue tiles.' },
          forelegs: { name: 'Lion’s forelegs', desc: 'Powerful **lion forelegs** symbolizing royal strength and courage.' },
          hindlegs: { name: 'Eagle’s hind legs', desc: 'Sharp **eagle hind legs** with talons — swift and unstoppable.' },
          tail: { name: 'Stinger on the tail', desc: 'A curved scorpion-like **stinger** ready to strike chaos monsters like **Tiamat**.' }
        },
        dragonHint: 'Explored {{n}} / 5 chimera parts of Mušḫuššu',
        dragonDone: 'All 5 parts discovered! Mušḫuššu combined snake, lion, eagle, and stinger into one fierce guardian.'
      },
      akitu_gardens: {
        kicker: 'Part II · Festivals & Ancient Wonders',
        title: 'Akitu Parade & the Hanging Gardens',
        body: 'Inside the Ishtar Gate ran the wide [[way|Processional Way]], built for **Akitu** — Babylon’s **New Year festival** around the **spring equinox** in March. Statues of **Marduk** and **Ishtar** paraded from temple to temple as spring planting began, praying for a rich **fall harvest**.\n\nNearby stood the legendary [[gardens|Hanging Gardens]] — one of the **Seven Wonders of the Ancient World**, said to be built by **Nebuchadnezzar II** for his Median (Persian / modern-day Iran) wife who missed lush forests.\n\nThey didn’t literally hang: plants grew on stepped ziggurat-like terraces watered by an **irrigation** pump. Yet historians aren’t sure they existed in Babylon at all!',
        try: 'Toggle Akitu & Hanging Gardens, run the pump & open the clues',
        tabs: [
          { id: 'gardens', label: '🌿 Hanging Gardens & Pump' },
          { id: 'akitu', label: '🎉 Akitu Spring Parade' }
        ],
        akituNote: 'Tap each season to see why **Akitu** mattered to every Babylonian family:',
        akituCycle: [
          { id: 'spring', label: 'March · Spring Equinox', text: '**Akitu Festival begins!** Marks both the new calendar year and the **planting season**. Statues of **Marduk** and **Ishtar** parade down the wide **Processional Way**.' },
          { id: 'summer', label: 'Summer · Irrigation', text: 'Farmers channel Euphrates water into fields while priests watch the constellations.' },
          { id: 'fall', label: 'Fall · Bountiful Harvest', text: 'The prayers of Akitu culminate in the **fall harvest** — feeding the city for the coming year.' }
        ],
        pumpTitle: 'How could water climb a desert terrace?',
        waterLabel: 'River Water',
        pumpLabel: 'Chain Pump',
        terraceLabel: 'Stepped Terraces',
        pumpOn: 'Pause pump',
        pumpOff: 'Start chain pump',
        detectiveTitle: '🔍 Historian’s Mystery: Did the Hanging Gardens exist in Babylon?',
        clues: [
          { title: 'Clue 1 · Who wrote about them?', detail: 'Our earliest descriptions come from later **Greek historians**, *not* from Babylonian records written during Nebuchadnezzar’s reign.' },
          { title: 'Clue 2 · What have archaeologists found?', detail: 'Excavations in Babylon have found **no strong archaeological evidence** and **no contemporary Babylonian texts** mentioning the gardens.' },
          { title: 'Clue 3 · Wrong city?', detail: 'Many scholars suspect the real terraced gardens were built earlier by Assyrian king **Sennacherib** in his capital **Nineveh**!' }
        ]
      },
      invaders: {
        kicker: 'Part III · Invaders (1595–627 BCE)',
        title: '1,000 Years of Outside Rulers',
        body: 'After Hammurabi’s death came Babylon’s long low point: for nearly a **thousand years**, outsiders dominated the city.\n\n- **Hittites (`1595 BCE`):** Sacked (captured & plundered) Babylon, stole **Marduk’s statue** for 250 years, and left. *(Fun fact: unlike Semitic Akkadian, Hittite is an **Indo-European** language — same family as English!)*\n- **Kassites (`1595–1155 BCE`):** Walked in from the [[zagros|Zagros Mountains]] and ruled Babylon for **over 400 years**.\n- **Assyrians (`1155–627 BCE`):** Fierce warriors who conquered Babylon (`1225 BCE`), stole Marduk *again*, and tried to put their god **Ashur** above him.',
        try: 'Trace each invader on the map & flip the Assyrian kings',
        routeTitle: 'Watch who invaded Babylon — and stole Marduk’s statue!',
        heistLabel: 'Marduk Statue Heists: {{n}}',
        groups: [
          { id: 'hittites', label: '1 · Hittites (1595 BCE)', badge: 'Raided & Left', heists: 1, text: 'Swept down from Anatolia, **sacked Babylon**, stole the **statue of Marduk** (returned 250 years later), and went home — leaving Babylon weak.' },
          { id: 'kassites', label: '2 · Kassites (1595–1155 BCE)', badge: '400+ Years', heists: 1, text: 'Seeing weakened Babylon, the **Kassites** marched down from the **Zagros Mountains** and calmly ruled Babylon for **over 400 years**.' },
          { id: 'assyrians', label: '3 · Assyrians (1225–627 BCE)', badge: 'Fierce Empire', heists: 3, text: 'Conquered Babylon in `1225 BCE`, stole Marduk again, and elevated their god **Ashur**. Later king **Sennacherib** burned and flooded Babylon — stealing Marduk *a third time*!' }
        ],
        rulersTitle: 'Two famous Assyrian kings (tap to flip)',
        rulers: [
          { front: 'Sennacherib', gloss: 'Destroyed Babylon (~689 BCE)', back: 'Burned and flooded Babylon to punish it after his son died in an uprising; may have built the real **Hanging Gardens** in **Nineveh**. His own sons may have killed him for disrespecting Marduk!' },
          { front: 'Ashurbanipal', gloss: 'The Scholar King (668–627 BCE)', back: 'Last great Assyrian king: rare **literate** ruler who built a **30,000-tablet library**, yet notoriously **cruel** toward rebellions. *(Fun fact: a 15-ft statue of him stands at San Francisco’s Civic Center!)*' }
        ],
        qPrompt: 'Which invaders came from the **Zagros Mountains** and ruled Babylon for over **400 years**?',
        qOpts: ['The Hittites', 'The Kassites', 'The Persians'],
        qRight: 'Right! After the Hittites sacked Babylon and left, the Kassites moved in from the Zagros Mountains for over four centuries.',
        qWrong: 'Not quite — the Hittites left right away, and the Persians arrived much later in 539 BCE.'
      },
      neobabylon: {
        kicker: 'Part III · Neo-Babylonian Empire & Fall (626–323 BCE)',
        title: 'Golden Age & Final Fall',
        body: 'When Assyria collapsed, **Nebuchadnezzar II** launched the **Neo-Babylonian Empire** (`626–539 BCE`) — Babylon’s **Golden Age** and the **largest city in the world**.\n\n- He built the **Ishtar Gate**, **3rd wall layer**, **Processional Way**, and **Etemenanki** — funded by plundering wealthy **Jerusalem** (enslaving thousands of Jews) and besieging **Tyre** for **13 years** across vital **Levant** trade routes between Mesopotamia, the Mediterranean, and Egypt.\n- This is why the **Hebrew Bible** portrays Nebuchadnezzar as a harsh oppressor.\n- In `539 BCE`, Babylon fell to the **Persians (Achaemenid Empire)** under **Cyrus the Great**.\n- `200 years later`, **Alexander the Great** conquered and adored Babylon, trying to make it his capital before dying there (buried in **Egypt**).',
        try: 'Play the 1,600-year timeline & inspect the final chapters',
        tlTitle: 'Babylon’s 1,600-Year Timeline (1894–323 BCE)',
        tlPlay: 'Play timeline',
        tlStop: 'Stop',
        mapTitle: 'Trade, Conquest & Fall on the Map',
        views: [
          { id: 'neobabylon', label: 'Nebuchadnezzar’s Levant', badge: '626–539 BCE', text: 'Jerusalem wasn’t a military giant, but it was **wealthy** and sat at the crossroads of **trade routes** linking Mesopotamia, the **Mediterranean**, and **Egypt**. Nebuchadnezzar plundered Jerusalem and besieged **Tyre** for 13 years to fund Babylon’s wonders.' },
          { id: 'persia', label: 'Cyrus the Great (Persia)', badge: '539 BCE', text: 'The Neo-Babylonian Empire fell to the **Persians (Achaemenid Empire)** led by **King Cyrus the Great** — ending native Babylonian independence.' },
          { id: 'alexander', label: 'Alexander the Great', badge: '331–323 BCE', text: '200 years later, **Alexander the Great** conquered Babylon and loved it. He planned to rebuild it as his imperial capital, but died there in `323 BCE`; his body was moved to **Egypt** for burial.' }
        ]
      },
      label_game: {
        kicker: 'Hands-On Practice',
        title: 'Label Ancient Babylon!',
        body: 'Time to test your eye on the full city panorama!\n\nPick a **landmark chip** below the map, then tap its matching spot on the **unlabeled drawing of Babylon**.\n\nPlace all **7 labels** correctly to unlock your city-planner celebration!',
        try: 'Select a label chip, then tap the matching landmark',
        bankTitle: 'Pick a label, then tap the map',
        placed: 'Placed {{n}} / {{total}}',
        promptPick: 'Now tap **{{name}}** on the map above.',
        right: '✓ Correct — that’s **{{name}}**!',
        wrong: '✗ That’s **{{actual}}** — try tapping **{{want}}** instead.',
        allDone: '🎉 Brilliant! You labeled every landmark of Ancient Babylon!'
      },
      summary: {
        kicker: 'Lesson Summary',
        title: 'Babylon at a Glance',
        body: 'You’ve traveled across **1,600 years** of Mesopotamian history — from a small Euphrates port to one of the ancient world’s greatest capitals.\n\nReview the color-coded highlights on the right, then take the **12-question quiz** to test what you’ve mastered. Want more? Try the **class-notes quiz** (your worksheet word for word, with every blank to fill) or **Extra practice** for endless generated questions!',
        try: 'Ready? Take the end-of-lesson quiz!',
        heads: [
          'Act I · Old Babylonian Empire (1894–1595 BCE)',
          'Act II · Monuments & Achievements',
          'Act III · Invaders, Golden Age & Fall (1595–323 BCE)'
        ],
        items: [
          { part: 'river', name: 'Euphrates & Sumuabum', desc: 'Port city along the Euphrates; King Sumuabum built the first dynasty.' },
          { part: 'walls', name: 'Hammurabi (1792 BCE)', desc: '“Builder of the land,” conquered Elam/Larsa & destroyed Mari, but failed to delegate.' },
          { part: 'stele', name: 'Code of Hammurabi', desc: '282 laws on a 7-ft public monolith: equal punishment, accuser proves guilt, class-based severity.' },
          { part: 'ziggurat', name: 'Astronomy & Etemenanki', desc: '12-section sky, Jupiter/Marduk tables; 300-ft ziggurat inspiring the Tower of Babel etiology.' },
          { part: 'gate', name: '3 Walls & Ishtar Gate', desc: '2-chariot mud-brick walls; Egyptian Blue glazed tiles with Adad’s bull & Marduk’s Mušḫuššu dragon.' },
          { part: 'gardens', name: 'Akitu & Hanging Gardens', desc: 'Spring equinox parade on Processional Way; terraced wonder — possibly actually in Nineveh.' },
          { part: 'invaders', name: 'Hittites, Kassites & Assyria', desc: '1,000 years of outside rule: Hittite raid, 400-yr Kassite rule, Sennacherib & scholar-king Ashurbanipal.' },
          { part: 'way', name: 'Nebuchadnezzar II → Fall', desc: 'Golden Age funded via Jerusalem/Levant; fell to Cyrus (Persia, 539 BCE) & later loved by Alexander.' }
        ]
      }
    },
    quiz: {
      q1: {
        prompt: 'Tap **Etemenanki**, the towering 300-foot stepped ziggurat built to worship Marduk.',
        explain: '**Etemenanki** is the towering stepped ziggurat at the top-right of the city — restored by Nebuchadnezzar II and the inspiration for the Tower of Babel.'
      },
      q2: {
        prompt: 'Why did Hammurabi’s Old Babylonian Empire quickly unravel after his death?',
        options: [
          'He never built walls or irrigation canals to protect the city.',
          'He hated delegating and never created a strong administrative chain of command.',
          'He moved the capital away from the Euphrates River.',
          'He outlawed trade with neighboring cities.'
        ],
        explain: 'Hammurabi insisted on managing everything himself without a proper **administrative system**, so future kings struggled to hold his empire together.'
      },
      q3: {
        prompt: 'Which of the following are **major takeaways of Hammurabi’s Code**?',
        options: [
          'Laws were carved publicly so everyone could know them.',
          'You were innocent until proven guilty by the accuser (with no police force).',
          'A royal police force investigated crimes and guaranteed identical penalties for all classes.',
          'Punishment severity depended on social class.'
        ],
        explain: 'Hammurabi’s Code was public, put the burden of proof on the accuser (no police force), and imposed **harsher punishments based on class**.'
      },
      q4: {
        prompt: 'Babylonian priests predicted the motion of Jupiter using **geometry and the heliocentric (sun-centered) model**, just like 15th-century European astronomers.',
        explain: '**False!** Unlike 15th-century European astronomers who used geometry and the heliocentric model, Babylonian priests predicted planets by keeping detailed **mathematical tables**.'
      },
      q5: {
        prompt: 'The Tower of Babel story explains why people around the world speak different languages. What is this kind of origin story called?',
        options: [
          'An etiology',
          'A faience relief',
          'A lunisolar table',
          'An administrative dynasty'
        ],
        explain: 'An **etiology** is a story that explains the **source or cause** of something — here, human linguistic diversity.'
      },
      q6: {
        prompt: 'Tap the **Ishtar Gate**, clad in “Egyptian Blue” glazed tiles imitating precious lapis lazuli.',
        explain: 'The **Ishtar Gate** was Babylon’s main entrance, decorated with golden reliefs of Adad’s bull and Marduk’s dragon Mušḫuššu.'
      },
      q7: {
        prompt: 'Watch the animated route on the map (`1595 BCE`): raiders swoop south from Anatolia to sack Babylon, steal Marduk’s statue, and return home. Who were they?',
        options: [
          'The Hittites',
          'The Kassites',
          'The Persians',
          'The Egyptians'
        ],
        explain: 'In `1595 BCE`, the **Hittites** sacked Babylon, didn’t stay to rule, and simply took Marduk’s statue home (returning him 250 years later).'
      },
      q8: {
        prompt: 'Why are historians unsure whether the **Hanging Gardens** ever stood in Babylon?',
        options: [
          'Babylon had no nearby river for irrigation.',
          'Nebuchadnezzar II forbade trees from being planted in the city.',
          'Earliest accounts are by later Greek historians, with no contemporary Babylonian records or archaeological proof — they may have been in Nineveh.',
          'Alexander the Great moved every brick of the gardens to Egypt.'
        ],
        explain: 'There is **no strong archaeological evidence** and **no contemporary Babylonian record** of the gardens; scholars think Sennacherib may have built them in **Nineveh**.'
      },
      q9: {
        prompt: 'The Assyrian king **Ashurbanipal** was both a literate scholar who created a 30,000-tablet library and a brutal ruler toward rebellions.',
        explain: '**True!** Ashurbanipal was unusually educated and literate for a Mesopotamian king, yet used extreme cruelty to deter uprisings.'
      },
      q10: {
        prompt: 'How did **Nebuchadnezzar II** fund Babylon’s massive Golden Age building projects?',
        options: [
          'By charging tourists to visit the Hanging Gardens.',
          'By plundering wealthy Levant trade centers like Jerusalem and enslaving thousands of Jews.',
          'By borrowing gold from King Cyrus of Persia.',
          'By conquering Athens and Sparta.'
        ],
        explain: 'Although **Jerusalem** wasn’t militarily strong, it was **wealthy** along key trade routes between Mesopotamia, the Mediterranean, and Egypt — funding Babylon’s monuments.'
      },
      q11: {
        prompt: 'Tap the **era on the timeline** when the Neo-Babylonian Empire fell to **Cyrus the Great and the Persian Empire** (`539 BCE`).',
        explain: 'In `539 BCE`, **Cyrus the Great** conquered Babylon for the Persian (Achaemenid) Empire, starting the final **Persia & Alexander** era (`539–323 BCE`).'
      },
      q12: {
        prompt: 'Match each figure or group to what they did in Babylon’s history.',
        left: ['King Sumuabum', 'Kassites', 'Sennacherib', 'Alexander the Great'],
        right: [
          'Turned Babylon into a kingdom and founded the 1st dynasty',
          'Came from the Zagros Mountains and ruled Babylon for 400+ years',
          'Assyrian king who burned and flooded Babylon to avenge his son',
          'Loved Babylon and tried to rebuild it as his capital before dying there'
        ],
        explain: 'Sumuabum founded the 1st dynasty; the Kassites ruled from the Zagros for 400+ years; Sennacherib destroyed Babylon; and Alexander tried to make it his capital.'
      }
    },
    practice: {
      landmarkPrompt: 'Tap **{{name}}** on the map of Ancient Babylon.',
      landmarkExplain: '**{{name}}**: {{desc}}',
      purposePrompt: 'Which landmark of Babylon matches this description?\n\n> {{desc}}',
      purposeExplain: 'That describes **{{name}}**.',
      rulerPrompt: 'Who matches this historical fact?\n\n> {{fact}}',
      rulerExplain: '**{{who}}**: {{fact}}',
      rulers: [
        { id: 'sumuabum', name: 'King Sumuabum', fact: 'Conquered the area around Babylon and founded the First Babylonian Dynasty (`1894 BCE`).' },
        { id: 'hammurabi', name: 'Hammurabi', fact: 'Nicknamed “builder of the land,” conquered Elam and Larsa, destroyed Mari, and carved 282 laws.' },
        { id: 'hittites', name: 'The Hittites', fact: 'Sacked Babylon in `1595 BCE`, spoke an Indo-European language, and stole Marduk’s statue without staying.' },
        { id: 'kassites', name: 'The Kassites', fact: 'Marched in from the Zagros Mountains after the Hittite raid and ruled Babylon for over 400 years.' },
        { id: 'sennacherib', name: 'Sennacherib', fact: 'Assyrian king who burned and flooded Babylon after his son died in an uprising; may have built the real Hanging Gardens in Nineveh.' },
        { id: 'ashurbanipal', name: 'Ashurbanipal', fact: 'Literate Assyrian “scholar king” who assembled a 30,000-tablet library yet crushed rebellions with extreme cruelty.' },
        { id: 'nebuchadnezzar', name: 'Nebuchadnezzar II', fact: 'Led Babylon’s Neo-Babylonian Golden Age, restored Etemenanki and built the Ishtar Gate, funded by plundering Jerusalem.' },
        { id: 'cyrus', name: 'Cyrus the Great', fact: 'Persian (Achaemenid) king who conquered the Neo-Babylonian Empire in `539 BCE`.' },
        { id: 'alexander', name: 'Alexander the Great', fact: 'Conquered Babylon 200 years after Persia, loved it, tried to rebuild it as his capital, and died there (`323 BCE`).' }
      ],
      tfBank: [
        { stmt: 'Babylon originally began as a port city along the **Euphrates River**.', ans: true, exp: 'True! Babylon grew from a river port on the Euphrates into a kingdom and empire.' },
        { stmt: 'Hammurabi’s Code gave **identical** punishments regardless of social class.', ans: false, exp: 'False! Punishment severity depended strongly on **social class**.' },
        { stmt: 'Babylon’s walls had **3 layers** of mud bricks and were wide enough for **two chariots** side-by-side.', ans: true, exp: 'True! The triple mud-brick walls were thick enough for two chariots and ideal for archers.' },
        { stmt: 'The blue tiles of the **Ishtar Gate** imitated precious **lapis lazuli** using copper-glazed faience (“Egyptian Blue”).', ans: true, exp: 'True! Rare blue glaze symbolized extreme wealth and prosperity.' },
        { stmt: 'The **Akitu** festival happened in the middle of winter to celebrate snowstorms.', ans: false, exp: 'False! **Akitu** happened around the **spring equinox** in March to mark the new year and planting season.' },
        { stmt: 'Under Hammurabi’s Code, a royal **police force** investigated crimes for victims.', ans: false, exp: 'False! There was **no police force** — the **accuser** had to prove the accused guilty.' },
        { stmt: 'Etemenanki stood about **300 feet tall**, nearly as tall as the **Statue of Liberty** (305 ft).', ans: true, exp: 'True! At ~300 ft, Etemenanki nearly rivaled the Statue of Liberty including its pedestal and flame.' },
        { stmt: 'The **Hittite** language belonged to the **Indo-European** family — the same family as English.', ans: true, exp: 'True! Unlike Semitic Akkadian, Hittite was an Indo-European language.' },
        { stmt: 'Archaeologists have uncovered detailed Babylonian blueprints proving the **Hanging Gardens** stood in Babylon.', ans: false, exp: 'False! There are **no contemporary Babylonian records** or strong archaeological proof — earliest accounts are Greek.' },
        { stmt: 'Nebuchadnezzar II besieged the Levant city of **Tyre** for **13 years**.', ans: true, exp: 'True! He crushed Levant kingdoms and besieged Tyre for 13 years.' },
        { stmt: 'After dying in Babylon, **Alexander the Great’s** body was moved to **Egypt** to be buried.', ans: true, exp: 'True! Alexander died in Babylon before finishing his rebuild, and his body was moved to Egypt.' },
        { stmt: 'Babylonian priests divided the sky into **12 equal sections** and tracked **Jupiter** (Marduk) with tables.', ans: true, exp: 'True! They tracked constellations and planets via tables to time festivals and seasons.' }
      ],
      bceEarlierPrompt: 'Which event happened **earlier** in history?\n\n- **{{a}}** (`{{ya}} BCE`)\n- **{{b}}** (`{{yb}} BCE`)',
      bceLaterPrompt: 'Which event happened **later** (closer to today)?\n\n- **{{a}}** (`{{ya}} BCE`)\n- **{{b}}** (`{{yb}} BCE`)',
      bceExplain: 'In BCE dates, larger numbers are older: **{{early}}** (`{{ye}} BCE`) happened **{{diff}} years before** **{{late}}** (`{{yl}} BCE`).',
      bceGapPrompt: 'Roughly how many years passed between **{{early}}** (`{{ye}} BCE`) and **{{late}}** (`{{yl}} BCE`)?',
      bceGapOpt: 'About {{n}} years',
      bceEvents: [
        { id: 'dyn1', yr: 1894, label: 'King Sumuabum founds the 1st Babylonian Dynasty' },
        { id: 'ham', yr: 1792, label: 'Hammurabi takes the throne of Babylon' },
        { id: 'hit', yr: 1595, label: 'The Hittites sack Babylon' },
        { id: 'assyr', yr: 1225, label: 'The Assyrians first conquer Babylon' },
        { id: 'senn', yr: 689, label: 'Sennacherib burns and floods Babylon' },
        { id: 'neo', yr: 626, label: 'The Neo-Babylonian Empire begins' },
        { id: 'pers', yr: 539, label: 'Cyrus the Great conquers Babylon' },
        { id: 'alex', yr: 323, label: 'Alexander the Great dies in Babylon' }
      ],
      codePrompt: 'A Babylonian scenario:\n\n> {{scenario}}\n\nWhich takeaway of **Hammurabi’s Code** explains this?',
      codeExplain: '**{{rule}}** — {{detail}}',
      codeCases: [
        { id: 'pub', scenario: 'A merchant walks to the public square and reads the 7-foot black monolith to check contract penalties.', rule: 'Everyone should know the laws', detail: 'Displaying all 282 laws in public meant citizens could see the rules for themselves.' },
        { id: 'debt', scenario: 'A trader refuses to pay a promised silver debt, and the court orders them to pay even more silver.', rule: 'Punishments equal the crime', detail: 'Violence was met with violence, while failing to pay was punished by requiring more payment.' },
        { id: 'spec', scenario: 'Two neighbors argue over a flooded barley field caused by an unpatched irrigation ditch, and find an exact law for it.', rule: 'A system to resolve specific disputes', detail: 'Hammurabi wrote 282 very specific laws to handle very specific real-world disputes.' },
        { id: 'proof', scenario: 'A homeowner accuses a neighbor of theft, but no officers come to investigate — the accuser must bring proof.', rule: 'Innocent until proven guilty by the accuser', detail: 'There was no police force to investigate on behalf of the accuser like today.' },
        { id: 'class', scenario: 'A commoner receives a far harsher punishment for striking a noble than a noble receives for striking a commoner.', rule: 'Punishment severity depended on class', detail: 'Lower classes received harsher penalties for the same crime and for offenses against higher-status people.' }
      ],
      mapPrompt: 'Tap **{{name}}** on the Ancient Near East map.',
      mapExplain: '**{{name}}**: {{clue}}',
      mapRegions: [
        { id: 'babylon', clue: 'Heart of both the Old and Neo-Babylonian empires along the Euphrates.' },
        { id: 'nineveh', clue: 'Assyrian capital of Sennacherib and Ashurbanipal — possibly the true site of the Hanging Gardens.' },
        { id: 'elam', clue: 'Eastern neighbor that stirred up trouble between Babylon and Larsa before Hammurabi conquered both.' },
        { id: 'larsa', clue: 'Neighboring southern city-state conquered by Hammurabi alongside Elam.' },
        { id: 'mari', clue: 'Wealthy upstream city completely destroyed by Hammurabi so it wouldn’t rival Babylon.' },
        { id: 'zagros', clue: 'Mountain home of the Kassites, who ruled Babylon for over 400 years.' },
        { id: 'levant', clue: 'Eastern Mediterranean trade corridor containing Jerusalem and Tyre.' },
        { id: 'persia', clue: 'Homeland of Cyrus the Great, who conquered Babylon in 539 BCE.' },
        { id: 'egypt', clue: 'Connected by Levant trade routes — and later the final burial place of Alexander the Great.' }
      ],
      symbolPrompt: 'In Babylonian culture and history, what was **{{term}}**?',
      symbolExplain: '**{{term}}**: {{def}}',
      symbols: [
        { id: 'marduk', term: 'Marduk', def: 'King of the Babylonian gods, linked to Jupiter and worshiped at Etemenanki.' },
        { id: 'adad', term: 'Adad', def: 'Babylonian rain and storm god represented by the bull reliefs on the Ishtar Gate.' },
        { id: 'mush', term: 'Mušḫuššu', def: 'Marduk’s chimera dragon (horned snake head, scales, lion forelegs, eagle hind legs, stinger) that helped defeat Tiamat.' },
        { id: 'faience', term: 'Faience (“Egyptian Blue”)', def: 'Copper-glazing tile technique used on the Ishtar Gate to imitate precious lapis lazuli.' },
        { id: 'relief', term: 'Relief sculpture', def: 'A form of sculpture where the design is raised out from a flat background.' },
        { id: 'akitu', term: 'Akitu', def: 'Babylon’s spring-equinox New Year festival featuring parades of Marduk and Ishtar along Processional Way.' },
        { id: 'etiology', term: 'Etiology', def: 'A story that explains the source or cause of something (such as the Tower of Babel explaining languages).' },
        { id: 'banimatim', term: 'Bani matim', def: 'Hammurabi’s nickname meaning “builder of the land” for his temples, irrigation, and walls.' }
      ],
      chronPrompt: 'Which sequence lists these three events in **exact chronological order** (earliest → latest)?',
      chronExplain: 'Remember BCE counts down: `{{y1}} BCE` → `{{y2}} BCE` → `{{y3}} BCE`.',
      causePrompt: '{{q}}',
      causes: [
        { id: 'delegate', q: 'What structural flaw caused Hammurabi’s Old Babylonian Empire to unravel after his death?', right: 'He refused to delegate or build an administrative chain of command.', distractors: ['He never carved written laws for his judges.', 'He relied too heavily on Persian governors.', 'He abandoned the Euphrates irrigation canals.'], exp: 'Hammurabi wanted everything done his own way, leaving no administrative system for later kings.' },
        { id: 'jerusalem', q: 'Jerusalem was not a major military power — why did Nebuchadnezzar II target it?', right: 'It was wealthy and sat on key trade routes between Mesopotamia, the Mediterranean, and Egypt.', distractors: ['It possessed the largest navy in the Persian Gulf.', 'It had previously stolen the statue of Marduk.', 'It was the capital of the Assyrian Empire.'], exp: 'Controlling the wealthy Levant trade corridor funded Nebuchadnezzar’s massive building projects.' },
        { id: 'astro', q: 'How did Babylonian planetary astronomy differ from ~15th-century European astronomy?', right: 'Babylonians predicted motion with arithmetic tables rather than geometric heliocentric models.', distractors: ['Babylonians used telescopes built from lapis lazuli.', 'Babylonians ignored Jupiter and only tracked the moon.', 'Babylonians divided the sky into 4 sections instead of 12.'], exp: 'Babylonian priests kept extensive tables of planetary positions rather than geometric sun-centered models.' },
        { id: 'mari', q: 'Why did Hammurabi completely destroy the city of Mari instead of leaving it intact?', right: 'He did not want Mari’s wealth and power to compete with Babylon.', distractors: ['Mari was built on top of Etemenanki.', 'Mari’s king stole the Ishtar Gate.', 'Mari belonged to Cyrus the Great.'], exp: 'Eliminating Mari removed a rich commercial rival in Mesopotamia.' },
        { id: 'senn', q: 'What triggered Assyrian king Sennacherib to burn and flood Babylon?', right: 'His son died during a Babylonian uprising, so he destroyed the city to punish it.', distractors: ['Babylon refused to lend him clay tablets for Nineveh’s library.', 'Hammurabi attacked Nineveh.', 'Babylon converted to worshipping Greek gods.'], exp: 'Sennacherib punished Babylon brutally after his son was killed in a rebellion — and stole Marduk’s statue again.' },
        { id: 'blue', q: 'Why were outsiders so struck by the blue tiles of the Ishtar Gate?', right: 'Blue was rare in nature and imitated precious lapis lazuli, broadcasting Babylon’s extreme wealth.', distractors: ['Blue bricks were stronger than granite against catapults.', 'Blue was the personal color of Cyrus the Great.', 'Blue tiles glowed in the dark to guide river boats.'], exp: 'Copper-glazed “Egyptian Blue” faience mimicked lapis lazuli — an unforgettable display of wealth and power.' }
      ],
      eraPrompt: 'Tap the **era on the timeline** in which this happened:\n\n> {{event}}',
      eraExplain: 'That happened during the **{{eraTitle}}** era (`{{years}}`).',
      matchPrompt: 'Match each name or term from Babylon’s history to its description.',
      matchExplain: 'Review any missed pairs above — every link connects a ruler, monument, or concept from Lesson 1.3.',
      matchPool: [
        { l: 'Hammurabi', r: 'Carved 282 public laws on a 7-ft black monolith' },
        { l: 'Etemenanki', r: '300-ft ziggurat to Marduk inspiring the Tower of Babel' },
        { l: 'Ishtar Gate', r: 'Blue faience entrance with bull and dragon reliefs' },
        { l: 'Mušḫuššu', r: 'Marduk’s dragon combining snake, lion, eagle, and stinger' },
        { l: 'Akitu', r: 'Spring equinox New Year parade on Processional Way' },
        { l: 'Hittites', r: 'Sacked Babylon in 1595 BCE and stole Marduk’s statue' },
        { l: 'Kassites', r: 'Ruled Babylon from the Zagros Mountains for 400+ years' },
        { l: 'Ashurbanipal', r: 'Literate Assyrian scholar king with a 30,000-tablet library' },
        { l: 'Nebuchadnezzar II', r: 'Led Babylon’s Golden Age and plundered Jerusalem' },
        { l: 'Cyrus the Great', r: 'Persian king who conquered Babylon in 539 BCE' }
      ]
    }
  }
});
