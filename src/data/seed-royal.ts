import type { Fort } from "@/lib/types";

export type SeedFort = Partial<Omit<Fort, "id" | "createdAt" | "updatedAt">> &
  Pick<
    Fort,
    | "slug"
    | "name"
    | "district"
    | "region"
    | "category"
    | "theme"
    | "lat"
    | "lng"
    | "elevation"
    | "visited"
    | "tagline"
    | "intro"
    | "history"
    | "specialty"
  >;

export const royalForts: SeedFort[] = [
  {
    slug: "raigad",
    name: "Raigad",
    marathiName: "रायगड",
    district: "Raigad",
    region: "Konkan / Western Ghats",
    category: "historical",
    theme: "royal",
    lat: 18.2335,
    lng: 73.4406,
    elevation: 820,
    visited: true,
    wishlisted: false,
    tagline: "The throne of Swarajya",
    intro:
      "On a flat-topped spur of the Sahyadris, 820 metres above the Konkan, Raigad holds the moment when a kingdom of ideas became a state. Here, on 6 June 1674, Chhatrapati Shivaji Maharaj was crowned, and the hill known as Rairi became the capital of the Maratha state.",
    history:
      "Raigad was long known as Rairi, a hill fort held by the Chandrarao More family of Jawli. Shivaji Maharaj took it in 1656 and recognised what the Mores had: the plateau's height, its sheer cliffs and its sightlines across the Konkan. He renamed it Raigad and, from 1662 onward, rebuilt it as a capital rather than a refuge — with a durbar hall, a mint, market streets, temples, water cisterns and granaries. After the coronation of 1674 it was the seat of the Maratha chhatrapati. The fort passed to the Mughals after 1689, was taken by the Marathas again in 1730 under the Peshwas, and was finally dismantled by the British in 1818, after which its stones were quarried for local building. What remains is a skeleton, but a remarkably legible one.",
    specialty: "Coronation site of Chhatrapati Shivaji Maharaj and first capital of the Maratha state",
    builtBy: "Held by the Chandrarao More family; rebuilt as a capital by Shivaji Maharaj from 1656",
    era: "17th century Maratha",
    timeline: [
      { year: "c. 1656", title: "Rairi is taken", text: "Shivaji Maharaj captures Rairi from the Mores of Jawli and renames it Raigad." },
      { year: "1662–1674", title: "A capital is built", text: "The plateau is rebuilt with a durbar hall, mint, market, temples and the great Maha Darwaja." },
      { year: "6 June 1674", title: "The coronation", text: "Shivaji is crowned Chhatrapati in a ceremony conducted by Gaga Bhatt of Varanasi, with lakhs of attendees according to contemporary accounts." },
      { year: "1689", title: "Fall to the Mughals", text: "After a long siege, Raigad is taken by Zulfikar Khan's forces; the fort changes hands repeatedly thereafter." },
      { year: "1818", title: "Dismantled", text: "The British demolish much of the fort after the Third Anglo-Maratha War; the ruins are later protected as a monument." },
    ],
    people: [
      { name: "Chhatrapati Shivaji Maharaj", role: "Founder of the Maratha state", text: "Chose Raigad as his capital and was crowned here in 1674." },
      { name: "Jijabai", role: "Rajmata", text: "Shivaji's mother, whose influence shaped the court at Raigad; she died here in 1674, shortly after the coronation." },
      { name: "Hiroji Indulkar", role: "Master builder", text: "Traditionally credited with supervising the building works at Raigad." },
    ],
    structures: [
      { name: "Maha Darwaja", text: "The main gate, approached by a steep path, with massive doors sheathed in iron spikes against elephants." },
      { name: "Rajwada / Durbar Hall", text: "The royal quarters and audience hall, where the Ashta Pradhan council met. Only plinths and pillar bases survive." },
      { name: "Nagarkhana", text: "The drum house above the Maha Darwaja, where ceremonial music announced arrivals." },
      { name: "Jagadishwar Temple", text: "The fort's principal temple, still in worship, near the queen's quarters." },
      { name: "Takmak Tok", text: "A sheer cliff edge traditionally used for executions — the fort's most vertiginous viewpoint." },
      { name: "Shivaji Samadhi", text: "The memorial raised at the cremation site of Shivaji Maharaj, near the Jagadishwar temple." },
    ],
    facts: [
      "Raigad's plateau is roughly 1.6 km from end to end, large enough for a town with markets and workshops.",
      "The fort once had a working mint; coins struck here carried the royal seal.",
      "A ropeway now connects the base village of Pachad to the fort, though the traditional step path remains the walkers' route.",
      "Nineteenth-century British writers called it the 'Gibraltar of the East' — a description of its defences, not a documented historical title.",
    ],
    trek: {
      difficulty: "Moderate (or easy by ropeway)",
      distance: "About 2.5 km one way from Pachad",
      duration: "1.5–2 hours up",
      route: "Pachad village → step path → Maha Darwaja → Nagarkhana → Rajwada plateau",
      baseVillage: "Pachad",
      bestSeason: "October to March",
    },
    landmarks: [
      { id: "raigad-maha-darwaja", name: "Maha Darwaja", lat: 18.2317, lng: 73.4423, description: "The main entrance, where the climb ends and the capital begins.", story: "The gate was built as a statement: iron spikes on heavy doors, a sharp turn to break a charging elephant, and a guardhouse above. Every visitor to the capital entered through this single throat of stone.", people: ["Shivaji Maharaj"], era: "1662–1674" },
      { id: "raigad-rajwada", name: "Rajwada & Durbar Hall", lat: 18.2339, lng: 73.4415, description: "The royal quarter and the hall of the Ashta Pradhan council.", story: "At this flat, windswept centre of the plateau the Maratha court conducted its business: revenue, treaties, fort repairs, naval plans. The hall itself is gone; the scale of its plinths is not.", people: ["Shivaji Maharaj", "Ashta Pradhan"], era: "17th century" },
      { id: "raigad-jagadishwar", name: "Jagadishwar Temple", lat: 18.2342, lng: 73.4409, description: "The fort's main temple, still active, beside the royal samadhi.", story: "Worship has continued at Jagadishwar for more than three centuries. The temple and the samadhi next to it are the emotional centre of the fort for most visitors.", people: ["Shivaji Maharaj"], era: "17th century" },
      { id: "raigad-takmak", name: "Takmak Tok", lat: 18.2368, lng: 73.4394, description: "A knife-edge cliff with a sheer drop into the Konkan.", story: "Tradition holds that Takmak Tok was used for executions — prisoners were thrown from the ledge. The tradition is widely repeated in local accounts, though firm contemporary documentation is thin. The drop is real enough.", era: "Maratha period" },
      { id: "raigad-samadhi", name: "Shivaji Maharaj Samadhi", lat: 18.2346, lng: 73.4410, description: "The memorial at the cremation site of the Chhatrapati.", story: "Shivaji Maharaj died at Raigad on 3 April 1680. The samadhi here marks the place where his body was consigned to fire — the quietest and most visited corner of the capital he built.", people: ["Shivaji Maharaj", "Sambhaji Maharaj"], era: "1680" },
    ],
    researchNote:
      "Dates for the coronation (6 June 1674) and Shivaji Maharaj's death (3 April 1680) follow the standard scholarly chronology. The 'execution cliff' tradition at Takmak Tok is local lore and is presented as such.",
  },
  {
    slug: "rajgad",
    name: "Rajgad",
    marathiName: "राजगड",
    district: "Pune",
    region: "Western Ghats",
    category: "historical",
    theme: "royal",
    lat: 18.246,
    lng: 73.6822,
    elevation: 1376,
    visited: true,
    wishlisted: false,
    tagline: "The first capital, before the crown",
    intro:
      "Rajgad — the King's Fort — is the high, exposed spine of the Murumbdev hill, and the first capital Shivaji Maharaj built with his own hands. Before Raigad, before the coronation, the young king held his court on these three fortified plateaus.",
    history:
      "Shivaji took the hillfort of Torna in 1646 and, on the neighbouring Murumbdev hill, began building what became Rajgad. It served as his capital for roughly a quarter of a century of campaigns, from the 1650s until Raigad took over the role. The fort's plan is unusual: three separate fortified shoulders — Padmavati Machi, Suvela Machi and Sanjeevani Machi — joined by a central citadel or balekilla at the highest point. It was from Rajgad that a great deal of the early Maratha state was administered, including the minting of the first Shivrai copper coins. The fort remained in Maratha hands, though it lost its status once the capital moved; its water cisterns and temples kept a small garrison and priestly community alive.",
    specialty: "Shivaji Maharaj's first self-built capital, with three machis and the Shivrai mint",
    builtBy: "Shivaji Maharaj, from about 1648 onward",
    era: "17th century Maratha",
    timeline: [
      { year: "1646", title: "Torna taken", text: "The sixteen-year-old Shivaji captures Torna, the beginning of the fort-building that would define his career." },
      { year: "c. 1648–1650s", title: "Murumbdev becomes Rajgad", text: "Building begins on the Murumbdev hill; the fort soon becomes the young king's capital." },
      { year: "1650s–1660s", title: "Capital and campaign base", text: "Rajgad administers the growing Maratha territory and serves as a base in the campaigns against Bijapur and the Mughals." },
      { year: "1670s", title: "Capital moves to Raigad", text: "Raigad becomes the seat of government; Rajgad retains a garrison and its religious establishments." },
    ],
    people: [
      { name: "Chhatrapati Shivaji Maharaj", role: "Builder and first ruler", text: "Begun as his capital while still a young jagirdar, and retained as a treasury fort thereafter." },
      { name: "Baji Prabhu Deshpande", role: "Commander", text: "Associated with the epic rearguard at Ghod Khind in 1660, in the campaigns fought from Rajgad." },
    ],
    structures: [
      { name: "Padmavati Machi", text: "The western plateau, with the Padmavati temple, water tank and the remains of workshops and granaries." },
      { name: "Suvela Machi", text: "A long, narrow wall of rock and fortification famous for its 'chimney' and rock-cut steps." },
      { name: "Sanjeevani Machi", text: "The eastern shoulder, with a temple and a long drop to the valley." },
      { name: "Balekilla", text: "The citadel at the summit, reached by rock-cut steps and once the residence of the royal family." },
      { name: "Padmavati Temple", text: "A small temple with a deep cistern, still kept and used by visitors." },
    ],
    facts: [
      "The fort stands on the Murumbdev hill; its later name, Rajgad, derives from raja, king.",
      "The earliest Shivrai copper coins are usually linked to the Rajgad period.",
      "None of the three machis is visible from the others along their whole length, which is why each needed its own defences and water.",
      "The fort's water system of rock-cut cisterns still holds potable water in the monsoon months.",
    ],
    trek: {
      difficulty: "Moderate to hard",
      distance: "About 5–6 km one way from Gunjavane",
      duration: "3–4 hours up",
      route: "Gunjavane → Pali Darwaja → Padmavati Machi → Suvela Machi → Balekilla",
      baseVillage: "Gunjavane (also approached from Donje / Velhe)",
      bestSeason: "October to February",
    },
    landmarks: [
      { id: "rajgad-pali-darwaja", name: "Pali Darwaja", lat: 18.2413, lng: 73.6790, description: "The main gate on the Gunjavane approach.", story: "A narrow gate cut into the hill's waist, watched over by bastions — the point at which a climb becomes an entry.", era: "17th century" },
      { id: "rajgad-padmavati", name: "Padmavati Machi", lat: 18.2444, lng: 73.6795, description: "The western plateau with temple, tank and fort buildings.", story: "Padmavati was the working heart of the fort: grain stores, water, and the temple that gave the machi its name.", era: "17th century" },
      { id: "rajgad-suvela", name: "Suvela Machi", lat: 18.2486, lng: 73.6851, description: "A long fortified ridge with rock-cut steps and a famous 'chimney'.", story: "The Suvela wall runs like a spine for nearly two kilometres. Its bastions were built to sweep the approach from the east, and the rock-cut chimney is one of the Sahyadris' most photographed bits of fortification.", era: "17th century" },
      { id: "rajgad-balekilla", name: "Balekilla", lat: 18.2465, lng: 73.6828, description: "The summit citadel.", story: "The highest point of the fort, reached by steep rock-cut steps. The royal quarters stood here, with a view across Torna, Sinhagad and the whole western line.", era: "17th century" },
    ],
  },
  {
    slug: "pratapgad",
    name: "Pratapgad",
    marathiName: "प्रतापगड",
    district: "Satara",
    region: "Western Ghats",
    category: "historical",
    theme: "royal",
    lat: 17.9362,
    lng: 73.5776,
    elevation: 1080,
    visited: true,
    wishlisted: false,
    tagline: "Where the Maratha state was tested",
    intro:
      "Pratapgad stands above the road between the Konkan and the Deccan, its two halves — upper and lower — separated by a saddle. The fort is inseparable from 10 November 1659, when Shivaji Maharaj met and killed Afzal Khan of Bijapur at its foot.",
    history:
      "Shivaji built Pratapgad in 1656 on a hill above the Par pass, with the advice of the sage Jijabai is said to have recommended, and with Moropant Trimbak Pingle traditionally credited for the design. Its purpose was strategic: watch the trade and army route between Wai and the Konkan. In 1659 the Bijapur court sent Afzal Khan with a large force. After negotiations arranged with apparent guarantees of safety, the two commanders met between the armies. In the encounter Afzal Khan was killed and his army routed — a victory that transformed Shivaji's standing among the Maratha deshmukhs. The fort later saw a Mughal attack under Jai Singh, and in 1818 it was taken by the British. Its temples and the tomb of Afzal Khan still stand within the ramparts, an unusual pairing.",
    specialty: "Site of the Battle of Pratapgad, 1659, and a fort with a double-gate approach",
    builtBy: "Shivaji Maharaj, 1656",
    era: "17th century Maratha",
    timeline: [
      { year: "1656", title: "A fort above the Par pass", text: "Pratapgad is built to command the road between Wai and the Konkan." },
      { year: "10 November 1659", title: "Battle of Pratapgad", text: "Afzal Khan's Bijapuri army is defeated; the Maratha victory becomes a turning point in the wars of the Deccan." },
      { year: "1666", title: "Mughal pressure", text: "During Jai Singh's campaign in the Deccan, Pratapgad is besieged and handed over under the terms of the treaty of Purandar." },
      { year: "1818", title: "British capture", text: "The fort passes to the British in the final Anglo-Maratha war." },
    ],
    people: [
      { name: "Chhatrapati Shivaji Maharaj", role: "Builder", text: "Built the fort in 1656 and commanded the Maratha force in 1659." },
      { name: "Afzal Khan", role: "Bijapuri commander", text: "Led the Bijapur expedition of 1659; killed in the meeting at the fort's foot. His tomb stands below the ramparts." },
      { name: "Moropant Trimbak Pingle", role: "Peshwa and builder", text: "Traditionally credited with the fort's construction plans." },
    ],
    structures: [
      { name: "Upper Fort", text: "Bhavani Temple, the shrine of the family goddess, and a statue of Shivaji Maharaj on horseback." },
      { name: "Lower Fort", text: "Barracks, granaries, and the Afzal Khan tomb — a reminder that the defeated commander was buried within the fort's precinct." },
      { name: "Maha Darwaja", text: "The main gate into the lower fort, with iron-spiked doors and a twisting approach." },
      { name: "Bhavani Temple", text: "A small, deeply venerated shrine, still visited by pilgrims and trekkers." },
    ],
    facts: [
      "The fort has two distinct fortified areas separated by a saddle, which is why visitors climb to the 'upper' and 'lower' forts separately.",
      "The sword associated with the 1659 encounter, the Bhavani talwar, is displayed in a museum in Satara, not at the fort.",
      "The fort's name means 'the fort of valour'.",
      "The road from Mahabaleshwar makes this one of the most accessible historic forts in the Sahyadris.",
    ],
    trek: {
      difficulty: "Easy",
      distance: "About 1 km of steps from the road head",
      duration: "45 minutes to an hour",
      route: "Road head below the fort → Maha Darwaja → lower fort → upper fort and Bhavani temple",
      baseVillage: "Pratapgad village / Mahabaleshwar road",
      bestSeason: "September to February",
    },
    landmarks: [
      { id: "pratapgad-bhavani", name: "Bhavani Temple", lat: 17.9366, lng: 73.5772, description: "Shrine of the family goddess at the summit.", story: "The temple gave the upper fort its purpose beyond defence. Its association with Bhavani was part of the political language of the Maratha state: sovereignty under a divine witness.", people: ["Shivaji Maharaj"], era: "17th century" },
      { id: "pratapgad-afzal-tomb", name: "Afzal Khan's Tomb", lat: 17.9349, lng: 73.5784, description: "The tomb of the Bijapuri commander, inside the lower fort.", story: "That the defeated general's tomb lies within the fort is one of the more striking facts about Pratapgad — a monument to an enemy kept within the walls of his defeat.", people: ["Afzal Khan"], era: "1659" },
      { id: "pratapgad-maha-darwaja", name: "Maha Darwaja", lat: 17.9354, lng: 73.5781, description: "The main gate into the lower fort.", story: "The gate's dog-leg plan and iron spikes were standard Maratha defensive grammar: no straight run at the doors, no easy elephant charge.", era: "1656" },
    ],
    researchNote:
      "The sequence of the 1659 meeting is described differently in Maratha and Bijapuri sources; this page follows the Maratha chronicle tradition while noting the contest over details.",
  },
  {
    slug: "panhala",
    name: "Panhala",
    marathiName: "पन्हाळा",
    district: "Kolhapur",
    region: "Western Ghats",
    category: "historical",
    theme: "royal",
    lat: 16.81,
    lng: 74.108,
    elevation: 977,
    visited: true,
    wishlisted: false,
    tagline: "The fort that held the ghats of Kolhapur",
    intro:
      "Panhala sits above the Kolhapur plain like a wall set on the edge of the ghats. Its double line of fortifications, its deep water systems and its long involvement in the Deccan wars make it one of the most substantial forts in Maharashtra.",
    history:
      "Panhala is traditionally dated to the 12th century and the Shilahara ruler Bhoja II, though its surviving works are largely of the Adil Shahi and Maratha periods. It changed hands between Bijapur and the Marathas repeatedly: Shivaji Maharaj took it in 1659 and held it until the treaty of 1665, retook it in 1673, and in 1674 he escaped from its siege at the head of a small party, the episode of the famous night march to Vishalgad. The fort later became a Maratha stronghold under the Peshwas and was elaborately remodelled, with the Sajja Kothi, the Andhar Bavadi and the Teen Darwaza among its best-known structures. It remained in use into the 19th century.",
    specialty: "A major Maratha–Adil Shahi fortress with celebrated water architecture and escape lore",
    builtBy: "Traditionally Bhoja II (12th century); substantially rebuilt under Bijapur and the Marathas",
    era: "12th century origins; 17th–18th century works",
    timeline: [
      { year: "1659", title: "Shivaji takes Panhala", text: "The fort is captured from Bijapur and becomes a key Maratha position in the southern Deccan." },
      { year: "1660–1665", title: "Siege and treaty", text: "A long Bijapuri siege ends with the fort handed over under the terms that followed the treaty of Purandar." },
      { year: "1673", title: "Retaken", text: "Shivaji recovers Panhala, which becomes a base for the southern campaigns." },
      { year: "1674", title: "The night march", text: "Shivaji and a small party break out of the besieged fort and ride for Vishalgad, an episode celebrated in Maratha memory." },
      { year: "18th century", title: "Peshwa remodelling", text: "The fort is refurbished with new gateways, water structures and a residence for the Peshwa's family." },
    ],
    people: [
      { name: "Chhatrapati Shivaji Maharaj", role: "Maratha commander", text: "Took the fort twice and made his escape from it in 1674." },
      { name: "Bhoja II", role: "Shilahara ruler", text: "Traditionally credited with the fort's founding in the 12th century." },
      { name: "Tararani", role: "Regent", text: "Associated with the Maratha court at Kolhapur and with Panhala's later history." },
    ],
    structures: [
      { name: "Teen Darwaza", text: "The triple gateway, one of the fort's grandest entrances." },
      { name: "Andhar Bavadi", text: "A concealed stepwell, designed so that water could be drawn under cover from bombardment." },
      { name: "Sajja Kothi", text: "A Peshwa-era palace pavilion on the edge of the fort with a wide view over the plain." },
      { name: "Someshwar Shikhar", text: "A temple and shrine area within the fortifications." },
      { name: "Panhala's walls", text: "A double circuit of walls and bastions, still largely traceable on foot." },
    ],
    facts: [
      "Panhala's water systems were designed to keep the garrison supplied through long sieges.",
      "The fort sits within a few kilometres of the Jyotiba temple, a major pilgrimage site.",
      "The 'Andhar' water structure uses concealed steps and corridors — a rare survival of hydraulic engineering.",
      "Panhala town still lives inside the fort's old enclosure.",
    ],
    trek: {
      difficulty: "Easy to moderate",
      distance: "About 5 km one way from Kolhapur's outskirts",
      duration: "1.5–2 hours",
      route: "Kolhapur → Panhala ghat road → Teen Darwaza → Sajja Kothi → Andhar Bavadi",
      baseVillage: "Panhala town",
      bestSeason: "July to February",
    },
    landmarks: [
      { id: "panhala-teen-darwaza", name: "Teen Darwaza", lat: 16.8125, lng: 74.1098, description: "The three-arched gateway that leads into the old town.", story: "Panhala was a town within walls and the Teen Darwaza was its public face — a ceremonial entrance into a fortified settlement, not just a military gate.", era: "18th century" },
      { id: "panhala-andhar-bavadi", name: "Andhar Bavadi", lat: 16.8093, lng: 74.1072, description: "A concealed stepwell.", story: "Water was the true currency of a siege. The Andhar Bavadi let the garrison draw water from inside, out of sight of the attackers' guns.", era: "Peshwa period" },
      { id: "panhala-sajja-kothi", name: "Sajja Kothi", lat: 16.8088, lng: 74.1105, description: "A Peshwa-era pavilion at the fort's edge.", story: "Sajja Kothi is remembered as the building where the young Sambhaji was confined in 1666, though the present structure dates from later Peshwa work. The view from its terrace is the fort's finest.", people: ["Sambhaji Maharaj"], era: "18th century" },
      { id: "panhala-someshwar", name: "Someshwar Shikhar", lat: 16.8102, lng: 74.1088, description: "A temple and shrine within the walls.", story: "Religious foundations inside the walls were part of the fort's social fabric, serving the permanent population as much as the garrison.", era: "17th–18th century" },
    ],
  },
];
