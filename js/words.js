// Everything the night says. Owner: Nyx (soul). Data only, nothing here touches the game.
// Voice: dry, tired, 3 am. Funny because it is true. No exclamation marks, no emoji, nothing real.
//
// GOSSIP[event] -> array of board lines (CAPITALS, max 22 per line, max 2 lines split by \n).
//                  GOSSIP.smash is an array of functions of the thing's name (keep names <= 18 long).
// THREADS       -> array of threads; a thread is [from, text] pairs, sent in order over a night.
// CITY          -> the city talking to the driver. Show as 'The city: ...'.
// ROADSIGNS     -> [destination, small line] for green highway signs.
// TITLES[twist](name) -> array of titles; pick one. name is the thing's name in lower case.
// STORIES       -> recurring characters. beats[0] is the first meeting ('start'). After that play the first
//                  unused beat whose `when` matches what the player did last time ('hit'|'missed'|'ignored'),
//                  else the next unused one. The 'any' beat is the ending: keep it for last.

const U = n => n.toUpperCase();

export const GOSSIP = {
  smash: [
    n => `WHO KILLED\nTHE ${U(n)}`, n => `RIP\n${U(n)}`, n => `DID YOU SEE\n${U(n)}`, n => `THE ${U(n)}\nHAD PLANS`,
    n => `LOCAL\n${U(n)} GONE`, n => `HE HIT\nA ${U(n)}`, n => `${U(n)}\nWAS PARKED`, n => `ASK HIM ABOUT\n${U(n)}`,
    n => `${U(n)}\nSAW NOTHING`, n => `NOT THE\n${U(n)}`, n => `WHOSE WAS\nTHE ${U(n)}`, n => `${U(n)}\nDOWN ON 4TH`,
    n => `ONE LESS\n${U(n)}`, n => `THAT WAS A\n${U(n)}`, n => `${U(n)}\nHAD A FAMILY`, n => `HE SAYS\nWHAT ${U(n)}`,
    n => `VIGIL FOR\n${U(n)}`, n => `${U(n)}\nTO SUE`, n => `WITNESS:\n${U(n)}`, n => `FORMERLY\n${U(n)}`,
    n => `MISSING:\n${U(n)}`, n => `${U(n)}\n2 AM - 2:41`, n => `NO MORE\n${U(n)}`, n => `WE LOVED\nTHE ${U(n)}`,
    n => `INSURANCE:\n${U(n)}? NO`, n => `${U(n)}\nSTARTED IT`, n => `HE OWES\n${U(n)}`, n => `FLAT NOW\n${U(n)}`,
    n => `BRAKE NEXT TIME\n${U(n)}`, n => `NEW ART:\n${U(n)}`, n => `${U(n)}\nWANTS A WORD`, n => `SORRY ABOUT\nTHE ${U(n)}`,
  ],
  chicken: [
    'HE DID NOT MOVE', 'NOBODY BLINKED\nWELL. ONE OF YOU', 'THAT WAS NOT BRAVE', 'THE OTHER GUY\nIS CRYING', 'IDIOT WINS', 'HELD THE LINE',
    'HIS MOTHER\nFELT THAT', 'WRONG WAY MAN\nRETHINKING', 'STEERING: NONE', 'YOU COULD HAVE\nJUST MOVED', 'SPINE DETECTED', 'BOTH LIVING\nFOR NOW',
    'DO NOT TRY THAT\nAGAIN. DO IT AGAIN',
  ],
  headon: [
    'HELLO. GOODBYE', 'TWO LANES\nONE OPINION', 'HE WAS ALSO\nGOING HOME', 'FACE TO FACE', 'YOU MET SOMEONE', 'WRONG WAY\nWHICH ONE OF YOU',
    'EXCHANGE DETAILS', 'THAT WAS PERSONAL', 'HEADLIGHTS\nTHEN NOTHING', 'INTRODUCED\nAT SPEED', 'ONE OF YOU\nWAS SURE', 'CALL YOUR MUM',
  ],
  crash: [
    'WELL', 'THERE IT IS', 'HE IS FINE\nTHE CAR IS NOT', 'THAT WILL BUFF OUT\nIT WILL NOT', 'NOBODY SAW\nEVERYBODY SAW', 'SIT DOWN A MINUTE',
    'TELL NO ONE', 'THE WALL WON', 'DRIVER SURPRISED\nBY SOLID OBJECT', 'WALK IT OFF', 'THIS IS WHY\nPEOPLE WALK', 'STILL NOT HOME',
    'THAT ONE HURT\nTOMORROW', 'ADD IT TO THE LIST',
  ],
  clean: [
    'SUSPICIOUSLY GOOD', 'IS HE SOBER\nNO', '30 SECONDS\nNOTHING BROKE', 'WHO TAUGHT HIM', 'DRIVING LIKE\nMUM IS IN THE CAR', 'THE CITY IS BORED',
    'NOT A SCRATCH\nGIVE IT TIME', 'CALM. TOO CALM', 'HE IS CONCENTRATING\nPOOR THING', 'CLEAN SO FAR', 'BEAUTIFUL\nHORRIBLY DRUNK', 'DO NOT LOOK\nAT THE PHONE',
    'THE MIRRORS\nARE IMPRESSED',
  ],
  drift: [
    'THE ROAD IS\nTHAT WAY', 'SIDEWAYS\nSTILL COUNTS', 'TYRES: WHY', 'HE KNOWS\nWHAT HE IS DOING', 'HE DOES NOT KNOW', 'SMOKE, NO FIRE',
    'THAT CORNER\nWAS OPTIONAL', 'LOOK AT HIM GO\nACROSS', 'RUBBER ON 9TH', 'NICE. DO NOT\nTELL ANYONE', 'STEERING\nSUGGESTIVELY', 'A LONG WAY ROUND',
    'MECHANIC SMILES',
  ],
  bigpot: [
    'BANK IT, IDIOT', 'THAT IS A LOT\nTO DROP', 'HE IS GETTING\nGREEDY', 'RENT MONEY', 'QUIT WHILE\nYOU WILL NOT', 'ODDS ARE IN.\nTHEY ARE BAD',
    'CARRYING TOO MUCH', 'EVERYONE IS\nWATCHING NOW', 'DO NOT SNEEZE', 'YOUR NIGHT\nYOUR FUNERAL', 'ONE MORE, HE SAID', 'HOLD IT\nHOLD IT',
  ],
  lostpot: [
    'ALL OF IT', 'HAD IT\nHAD IT', 'THE HOUSE WINS', 'EASY COME\nVERY EASY GO', 'YOU SHOULD\nHAVE BANKED', 'SILENCE, PLEASE',
    'WE SAW YOUR FACE', 'GONE LIKE\nYOUR TAXI FARE', 'BROKE AT 2:41', 'IT WAS A GOOD ONE', 'NOBODY BELIEVES\nYOU HAD IT', 'THAT WAS RENT',
  ],
  boost: [
    'WHY THE HURRY', 'NOW HE HURRIES', 'FOOT DOWN\nBRAIN OFF', 'THE BED CAN WAIT', 'THERE HE GOES', 'SPEED WILL NOT\nSOBER YOU',
    'LEAVING SO SOON', 'PHYSICS IS WATCHING', 'THAT PEDAL AGAIN', 'HE FOUND\nTHE OTHER GEAR', 'HOLD ON TO\nYOUR KEBAB', 'NEIGHBOURS: AWAKE',
  ],
  fast: [
    'THAT IS TOO FAST', 'WHO IS THAT', '2:41 AM\nSTILL AT IT', 'THE CAMERAS\nGAVE UP', 'BLINK AND\nHE IS THERE', 'SLOW DOWN\nHE WILL NOT',
    'ORANGE BLUR\nSEEN HEADING OUT', 'HE IS LATE FOR\nBEING ASLEEP', 'YOUR ORGANS\nARE BEHIND YOU', 'LAMP POSTS\nCOMPLAIN', 'FASTER THAN\nTHE HANGOVER', 'FINE. FINE.\nIT IS FINE',
    'SOMEONE TAKE\nHIS KEYS',
  ],
  slow: [
    'ARE YOU OK', 'PARKING?', 'ENJOYING THE VIEW', 'HE REMEMBERED\nSOMETHING', 'GRANDMA PASSED\nYOU', 'THE NIGHT WILL\nNOT WAIT',
    'FALLING ASLEEP\nDO NOT', 'CAUTIOUS. WEIRD', 'READING OUR SIGNS', 'IS IT THE KEBAB', 'PULL OVER OR\nPULL YOURSELF', 'WE CAN SEE YOU\nTEXTING',
  ],
  cop: [
    'BLUE LIGHTS\nNOT YOURS. YOURS', 'ACT NORMAL', 'HE SAW THAT', 'OFFICER HAS\nTIME TONIGHT', 'LICENCE? HA', 'DO NOT WAVE',
    'YOU ARE BEING\nDISCUSSED', 'TWO UNITS\nZERO PATIENCE', 'BLOW HERE LATER', 'HE HAS YOUR PLATE', 'PRETEND YOU\nARE A TAXI', 'THE LAW IS\nRIGHT BEHIND YOU',
    'SAY NOTHING',
  ],
  over: [
    'THAT CAR FLEW', 'LOOK UP\nTOO LATE', 'UNDER, NOT INTO', 'INCOMING\nOUTGOING', 'HIS ROOF\nYOUR ROOF. CLOSE', 'CARS DO THAT NOW',
    'NOBODY ELSE\nSAW THAT', 'AIRBORNE HATCHBACK', 'DUCK. GOOD', 'IT LANDED\nBADLY', 'WHERE WAS IT\nGOING', 'TRAFFIC REPORT:\nABOVE YOU',
  ],
  idle: [
    'IT IS 2:41\nIT HAS BEEN', 'DRINK SOME WATER', 'YOU SAID ONE', 'YOUR BED CALLED', 'SHE SAW YOUR STORY', 'WHERE IS\nYOUR JACKET',
    'CHECK YOUR POCKET', 'YOU HAVE WORK\nAT NINE', 'KEBAB IN 200 M', 'HOME IS FINE\nWITHOUT YOU', 'HE IS STILL\nDANCING', 'YOU KISSED A SPEAKER',
    'THE BOUNCER\nREMEMBERS', 'NOBODY IS\nAT AFTERS', 'EVERYONE IS\nAT AFTERS', 'TEXT MUM\nNOT THAT TEXT', 'LOST: ONE SHOE', 'FOUND: ONE SHOE',
    'YOU PAID FOR\nTHE WHOLE TABLE', 'THAT WAS NOT\nYOUR COAT', 'ASK ABOUT\nTHE GOAT', 'SUNRISE CANCELLED', 'NO VACANCY', 'WE ARE OPEN\nUNFORTUNATELY',
    'THE MOON IS\nAWARE', 'YOU LOOK TIRED', 'YOU LOOK GOOD\nFROM FAR', 'BED. BEDBEDBED', 'WHO HAS SAM', 'DO NOT RING HER',
    'ASPIRIN 24H', 'THE FOUNTAIN\nWAS NOT A POOL', 'LAST TRAIN LEFT\nWITHOUT COMMENT', 'YOUR CARD\nIS STILL IN THERE', 'IT IS A SCHOOL\nNIGHT',
  ],
};

const t = (from, ...m) => m.map(x => [from, x]);
export const THREADS = [
  t('Maya', 'did you get home', 'your location says a river', 'now it says airport', 'you cannot walk that fast', 'are you DRIVING', 'i am not angry. i am typing slowly', 'ok i am angry', 'just blink your lights. i am at the window'),
  t('Sam', 'bro where are you', 'i have your jacket', 'i have someone\'s jacket', 'there is a passport in it', 'its not yours', 'the man would like it back', 'he is very tall', 'i told him your name'),
  t('Dani', 'do NOT text your ex', 'i can see you typing', 'put the phone in the glovebox', 'why does the glovebox have signal', 'what did you send', 'she sent me a screenshot', 'its a photo of a traffic cone', '"miss u" to a cone is new'),
  t('Mum', 'Are you asleep', 'I had a dream you were in a car', 'Ring me when you wake up', 'Why did you read that', 'It is three in the morning love', 'Your father is putting his shoes on', 'He cannot find the other one', 'Just come home. There is soup'),
  t('Him', 'you left without saying bye', 'thats fine', 'its actually fine', 'i am not fine', 'i kept your lighter', 'i dont smoke. i just hold it', 'ignore that'),
  t('Her', 'saw you leave', 'you waved at a coat stand', 'it was nice. you meant it', 'i am getting chips', 'there are two portions', 'the second one is going cold', 'i ate it. you had your chance'),
  [['AFTERS (11)', 'Jo: whose flat'], ['AFTERS (11)', 'Kit: not mine'], ['AFTERS (11)', 'Sam: we are already in one'], ['AFTERS (11)', 'Jo: whose'], ['AFTERS (11)', 'Kit: there is a man asleep here'], ['AFTERS (11)', 'Sam: he lives here'], ['AFTERS (11)', 'Jo: he is awake now'], ['AFTERS (11)', 'Kit: new location dropped']],
  [['THE LADS', 'Rex: who paid'], ['THE LADS', 'Oz: not me'], ['THE LADS', 'Rex: it says 640'], ['THE LADS', 'Oz: thats the driver'], ['THE LADS', 'Rex: he bought a round for the queue'], ['THE LADS', 'Oz: the queue outside'], ['THE LADS', 'Rex: legend. also send money']],
  t('Unknown', 'is this the guy with the orange car', 'you took my parking space', 'at 11pm. i have thought about it since', 'i am in the car behind', 'not that one. the next one', 'i only want to talk about the space', 'you know what. keep it'),
  t('Unknown 2', 'found your wallet', 'there is no money in it', 'there was no money in it', 'i have put a fiver in. it was sad', 'where do i post it', 'the address on your card is a pub'),
  t('Bank', 'Was this you: 2:02, 64.00, CLUB DOOR', 'Was this you: 2:09, 64.00, CLUB DOOR', 'Was this you: 2:30, 310.00, A GOAT', 'Reply YES or NO', 'You replied: maybe', 'We have frozen your card', 'We have frozen it again. Please stop'),
  t('Taxi', 'Your driver is 4 min away', 'Your driver is 4 min away', 'Your driver can see you', 'Your driver asks why you are driving', 'Your driver has cancelled', 'Cancellation fee: 6.00', 'Rate your trip'),
  t('Gym', 'We miss you', 'Your class is at 7 AM', 'Leg day', 'You booked it at 1:14 AM', 'You booked nine of them', 'No refunds. See you soon champion'),
  t('Priya', 'you up', 'work thing: did you send the deck', 'you sent the deck', 'you sent it to the client', 'you added a message', 'it says "love you guys"', 'they replied. they love you too', 'take the day. take two'),
  t('Landlord', 'Your neighbour says there is music', 'You are not home', 'So who is playing it', 'I am going round', 'There are nine people here', 'They say you invited them', 'I have accepted a drink', 'Rent is still due Friday'),
  t('Theo', 'i am getting married today', 'today as in in seven hours', 'you have the rings', 'tell me you have the rings', 'check the cup holder', 'why is there one ring', 'dont come to the wedding. bring the ring and leave'),
  t('Kebab place', 'Order ready', 'Order still ready', 'It is getting old, boss', 'We have closed. It is on the step', 'A fox has it now', 'The fox says thank you'),
  t('Nan', 'WHO IS THIS', 'OH IT IS YOU', 'I AM ALSO UP', 'WON 40 AT CARDS', 'DO NOT TELL YOUR MOTHER', 'DRIVE NICELY SHE SAID TO SAY'),
  t('Boss', 'Ignore this until morning', 'Why have you liked it', 'Why have you liked it from 2019', 'That photo is of my boat', 'You commented "nice boat"', 'It is a nice boat. See me at nine'),
  t('Jules', 'you said you were fine to drive', 'you said it to a plant', 'the plant believed you', 'i didnt', 'pull over somewhere lit', 'you wont will you', 'then dont miss. please'),
  t('Vet', 'Reminder: your appointment', 'For: Biscuit', 'You do not have a Biscuit on file at home', 'You registered Biscuit at 1:50 AM', 'Biscuit is a traffic cone', 'Biscuit is doing well'),
  t('Home', 'the hall light is on', 'i left it on for you', 'the door moved again. sorry', 'we are on the next street now', 'no. the one after', 'your key will know', 'keep coming'),
  t('Maya (later)', 'sun is coming up', 'i did not sleep', 'i made toast for two', 'if you are reading this stop reading', 'look at the road', 'i will be on the step'),
];
export const PHONE = THREADS.flat();

export const CITY = [
  'home is just round this one', 'four minutes. same as before', 'I moved your street. You looked busy', 'you drive better when you do not think', 'stay. I have more lights',
  'your bed is fine. it has moved on', 'that was your turning. I hid it', 'two more bridges. I mean six', 'nobody drives me like that', 'I kept a green light for you. Look',
  'if you go home, who do I talk to', 'it is closer than it was. that is a lie', 'you looked at your phone. I saw', 'careful. I only have one of you', 'I put your door somewhere safe',
  'the sun asked for you. I said no', 'left is fine. right is fine. stay is better', 'I remember you from Saturday', 'your house says hello. barely', 'we are nearly there. define we',
  'I made that tunnel longer. You are welcome', 'you missed a bin. Good. I liked that one', 'every red light is me wanting a chat', 'do that again. Slower. No, faster', 'you are not lost. I have you',
  'there is a shortcut. I ate it', 'home is 2 km. it was 2 km at one', 'I turned the whole strip up for you', 'you smell of the smoke machine', 'that lamp post has been through enough',
  'you could live here. you do', 'my other drivers are all taxis', 'I only do this for the pretty ones', 'your key still fits something', 'the next right is definitely real',
  'I have called ahead. Nobody answered', 'you will regret this beautifully', 'no one else is awake enough to see it', 'I would miss you. Briefly. Then all day', 'tell me again where you live',
  'that street is closed for feelings', 'I am the long way round', 'your postcode is more of a mood now', 'the river is where I left it. Mostly', 'nice line. I drew it for you',
  'stay on it. I mean that one', 'you are doing so well it worries me', 'your neighbours moved. So did their house', 'one more lap and I will tell you', 'it was never four minutes',
  'I built this road an hour ago', 'mind the kerb. it is new', 'you can sleep when I do', 'the club is behind you. and ahead', 'I would not say drunk. I would say loud',
  'the windows are all yours tonight', 'somebody left a light on. not for you', 'somebody left a light on. for you', 'the last one to leave is my favourite', 'I will get you home. eventually is a time',
  'do not thank me yet', 'you keep choosing me', 'blink. There. New district',
];

export const ROADSIGNS = [
  ['Home', '4 min'], ['Home', 'still 4 min'], ['Home', 'allegedly'], ['Home', 'not this one'], ['Home', 'moved'], ['Your bed', 'keep going'], ['Your bed', 'gave up'],
  ["Ex's house", 'do not exit'], ["Ex's house", 'you know the way'], ['Noodles', '1 km'], ['Regret', 'next exit'], ['Regret', 'all lanes'], ['Sunrise', 'not yet'],
  ['Afters', 'last exit'], ['Afters', 'ask for Kit'], ['Bad idea', 'keep left'], ['Worse idea', 'keep right'], ['Water', 'you passed it'], ['Dignity', 'closed for works'],
  ['Your jacket', '6 km back'], ['Your shoe', 'hard shoulder'], ['Work', 'in 6 hours'], ['Mum', 'still awake'], ['Sleep', 'no exit'], ['Sobriety', 'long way'],
  ['Kebab', 'now or never'], ['Taxi rank', 'too late'], ['Your dignity', 'lost property'], ['Last week', 'u-turn'], ['The club', 'all directions'], ['The club', 'you left it'],
  ['Apology', 'due tomorrow'], ['Hangover', 'ahead'], ['Hangover', 'queue likely'], ['Your keys', 'check pocket'], ['Money', 'left at the bar'], ['Morning', 'slow down'],
  ['Airport', 'why not'], ['Nowhere', '12 min'], ['Somewhere lit', 'pull over'], ['Lost property', 'ask for you'], ['Old flame', 'merging'], ['Good choices', 'exit closed'],
  ['Home', 'for real this time'],
];

export const TITLES = {
  giant: n => [`That is a large ${n}`, `The ${n} grew`, `Oversized ${n} ahead`, `Nobody ordered that ${n}`],
  tiny: n => [`A very small ${n}`, `${n}, travel size`, `The ${n} shrank. Be kind`, `Mind the little ${n}`],
  gold: n => [`Solid gold ${n}`, `The expensive ${n}`, `Somebody's retirement ${n}`, `Do not sell the ${n}`],
  light: n => [`The ${n} is lit from inside`, `${n} made of light`, `That ${n} is humming`, `Do not stare at the ${n}`],
  burning: n => [`The ${n} is on fire`, `${n}, well done`, `Someone lit the ${n}`, `It was a nice ${n}`],
  ghost: n => [`The ${n} is not there`, `Late ${n}`, `Ghost of a ${n}`, `The ${n} you hit earlier`],
  neon: n => [`${n}, open late`, `The ${n} signed with the club`, `Electric ${n}`, `The ${n} wants attention`],
  disco: n => [`The ${n} is a mirror ball`, `${n} on the dance floor`, `Seven hundred tiny ${n}s`, `The ${n} is having a night`],
  chrome: n => [`Polished ${n}`, `You can see yourself in the ${n}`, `Chrome ${n}. Why`, `The ${n} got detailed`],
  oil: n => [`The ${n} is slick`, `Rainbow ${n}`, `The ${n} leaked`, `Do not touch the ${n}`],
  ice: n => [`Frozen ${n}`, `The ${n} on ice`, `The ${n} is very cold about it`, `Black ice, white ${n}`],
  shadow: n => [`Only the ${n}'s shadow`, `The dark ${n}`, `Something ${n} shaped`, `The ${n} with the lights off`],
  glitch: n => [`The ${n} is buffering`, `${n}. ${n}. ${n}`, `Your eyes, or the ${n}`, `The ${n} skipped a frame`],
  swarm: n => [`Every ${n} in town`, `Too many of the ${n}`, `The ${n} brought friends`, `${n} rush hour`],
  trio: n => [`Three of the ${n}`, `The ${n} and both cousins`, `${n}, again, again`, `A committee of ${n}s`],
  slow: n => [`The ${n} is taking its time`, `Slow ${n}`, `The ${n} has nowhere to be`, `The ${n}, eventually`],
  fast: n => [`The ${n} is late`, `Fast ${n}`, `The ${n} has somewhere to be`, `That ${n} overtook you`],
  beat: n => [`The ${n} knows the song`, `${n} on the one`, `The ${n} will not stop nodding`, `Four to the floor, one ${n}`],
  chased: n => [`Who is chasing that ${n}`, `The ${n} is wanted`, `The ${n} did something`, `Runaway ${n}`],
};

const b = (when, line, idea) => ({ when, line, idea });
export const STORIES = [
  { id: 'groom', name: 'The groom', thing: 'a wedding arch on a flatbed', beats: [
    b('start', 'Have you seen a wedding. About yea big', 'A man in a morning suit stands on the flatbed beside the arch, scanning the street.'),
    b('ignored', 'You looked right at me. I saw you look', 'He is now on foot in the middle lane holding a bouquet up like a taxi fare.'),
    b('hit', 'That was the arch. We were getting under that', 'Half an arch drags behind the flatbed, throwing petals and sparks.'),
    b('missed', 'She said 3 pm. Or did she say Tuesday', 'He sits on the kerb with a tiered cake next to him and one candle.'),
    b('hit', 'Fine. Take the cake as well', 'A tiered cake stands alone on a trolley rolling across the outer lane.'),
    b('any', 'Found it. Wrong bride. Lovely people', 'A whole wedding party dances on an open bus, the groom waving from the front.')] },
  { id: 'sofa', name: 'Sofa man', thing: 'a brown sofa', beats: [
    b('start', 'Mind the sofa', 'Two men carry a sofa slowly across the far lane.'),
    b('hit', 'That was my sofa. Was', 'He sits on the broken half in the road, arms folded, watching you pass.'),
    b('missed', 'You nearly had my sofa. I saw the intent', 'He follows in a small van with the sofa roped to the roof.'),
    b('ignored', 'No hello. After everything', 'He is on the sofa on a footbridge, pointing down at your car.'),
    b('hit', 'Second sofa. Are you collecting them', 'The sofa now has a floor lamp and a side table with it, all in your lane edge.'),
    b('any', 'I have a bed now. Do not even think', 'A double bed glides past on casters, him in it, asleep, hazard lamps on the headboard.')] },
  { id: 'cop', name: 'Officer Dunn', thing: 'a patrol car with one working light', beats: [
    b('start', 'Evening. Or whatever this is', 'A patrol car waits dark under a bridge and lights one side as you pass.'),
    b('missed', 'I had you. I had you right there', 'The patrol car is sideways across two lanes, door open, him slapping the roof.'),
    b('ignored', 'Do not pretend you cannot see a whole policeman', 'He stands on the bonnet of the moving car with a torch aimed at your window.'),
    b('hit', 'That is it. This is between us now', 'The patrol car returns with no front bumper and a second light taped on.'),
    b('hit', 'I have booked the day off for this', 'His own little hatchback, private plates, a suction-cup blue lamp on top.'),
    b('any', 'Go home. No. I mean it. Which way is mine', 'He leans on his parked car eating chips and does not look up.')] },
  { id: 'taxi', name: 'The taxi man', thing: 'a red cab', beats: [
    b('start', 'Do I know you', 'A red cab pulls level and the driver squints across.'),
    b('ignored', 'Flat 6. Green door. No. Was that you', 'The cab is ahead with its boot open and somebody else\'s suitcases in it.'),
    b('missed', 'You tipped me in buttons. Now I remember', 'The cab is parked across the lane with him holding up a jar of buttons.'),
    b('hit', 'Yes. That is how I remember you', 'The cab limps along with a door tied on, meter still running.'),
    b('missed', 'Your sister says ring her', 'He holds a phone out of the window towards you as you go by.'),
    b('any', 'I was thinking of someone else. Good luck', 'The cab turns off at a sign that says Home, light on, empty.')] },
  { id: 'piano', name: 'The piano woman', thing: 'an upright piano', beats: [
    b('start', 'It is not stolen. It is going home', 'A woman in a long coat pushes a piano along the kerb.'),
    b('missed', 'Thank you. You swerve in B flat', 'She plays it standing as it rolls downhill in the outer lane.'),
    b('hit', 'That was the good end', 'The piano is missing its right side and spills keys across the road.'),
    b('ignored', 'Nobody listens after two', 'A lone lamp, the piano and her, on the central island, still playing.'),
    b('any', 'Last one. This is for the orange car', 'A grand piano on a flatbed under one white spotlight, her bowing.')] },
  { id: 'goat', name: 'The goat man', thing: 'a goat on a rope', beats: [
    b('start', 'He is not mine. You bought him', 'A tired man walks a goat along the pavement and points at you.'),
    b('ignored', 'He misses you. I do not care, he does', 'The goat rides in the back of a three wheeler looking straight at you.'),
    b('missed', 'Good. He has had a night', 'The man sleeps at a bus stop while the goat eats the timetable.'),
    b('hit', 'You got the rope. Now he is loose', 'The goat runs flat out down the hard shoulder trailing the rope.'),
    b('missed', 'He has friends now', 'Six goats stand on the roof of a parked bus.'),
    b('any', 'I am keeping him. Do not ring me', 'The goat sits in the front seat of a passing car, belted in, the man driving.')] },
  { id: 'bride', name: 'The runaway', thing: 'white heels and a scooter', beats: [
    b('start', 'You did not see me', 'A woman in a wedding dress rides a scooter with her shoes on the handlebars.'),
    b('missed', 'If a man with an arch asks, I am in Peru', 'She tucks in behind a truck, veil streaming out to the side.'),
    b('hit', 'That was the something borrowed', 'The veil catches on your mirror side and a shoe bounces over the road.'),
    b('ignored', 'Good. Perfect. Keep not seeing me', 'She eats noodles at a stall in full dress under a pink tube light.'),
    b('any', 'Tell him I said left, not no', 'The scooter and the flatbed arch side by side at a red light, neither looking.')] },
  { id: 'courier', name: 'Courier 88', thing: 'a tower of parcels on a moped', beats: [
    b('start', 'Parcel for you. Not here though', 'A moped wobbles under a stack of boxes taller than a bus stop.'),
    b('ignored', 'I rang. I rang the bell at you', 'He rides alongside, holding out a clipboard for a signature.'),
    b('hit', 'That one said fragile', 'Boxes burst across two lanes, one of them full of fish tank.'),
    b('missed', 'Left it with a neighbour. The neighbour is a fox', 'A single box sits in a lane with a fox on top of it.'),
    b('any', 'It was your shoe. All this for your shoe', 'The moped stops in a clean pool of light, him holding up one shoe.')] },
  { id: 'dj', name: 'The DJ', thing: 'a sound stack on a pickup', beats: [
    b('start', 'You left in the middle of my set', 'A pickup with a wall of speakers booms past, one man behind two decks.'),
    b('ignored', 'Nod. Just once. I need it', 'The stack is ahead, every cone lit, him staring back over the tailgate.'),
    b('missed', 'You swerved on the drop. I noticed', 'He throws both arms up as the whole truck flashes white.'),
    b('hit', 'That was the bass bin. That was the whole thing', 'A speaker cabinet tumbles off and the truck plays only the high end.'),
    b('any', 'One more. You are not allowed to leave', 'The pickup is parked sideways as a booth, a small crowd round it in your lane edge.')] },
  { id: 'aunt', name: 'Aunt Roz', thing: 'a mobility scooter with a flag', beats: [
    b('start', 'Is that you. Look at the size of you', 'An old woman on a mobility scooter keeps pace with traffic.'),
    b('ignored', 'I taught you to wave', 'She is ahead again, waving a whole umbrella at you.'),
    b('missed', 'Better. Your cousin would have hit me', 'She overtakes you on the inside, flag flat with speed.'),
    b('hit', 'Right. I am telling your mother', 'The scooter is on its side, her on the phone, shaking her head.'),
    b('any', 'I have made sandwiches. Pull in. No? Fine', 'She sits at a folding table on the central island with a lamp and a flask.')] },
  { id: 'bouncer', name: 'The doorman', thing: 'a velvet rope between two posts', beats: [
    b('start', 'Not tonight', 'A huge man in black stands beside a rope on the kerb.'),
    b('ignored', 'You cannot leave either. Not in those shoes', 'The rope is stretched across an outer lane, him holding one end.'),
    b('missed', 'Slick. Still not tonight', 'Three identical doormen stand in a row under one red lamp.'),
    b('hit', 'That was velvet', 'He walks down the lane dragging a bent post, very calm.'),
    b('any', 'Go on then. In you come', 'The rope is lifted over a whole side street full of strobes.')] },
  { id: 'astronaut', name: 'Man in the suit', thing: 'a space suit from a costume shop', beats: [
    b('start', 'Which planet is this', 'A man in a space suit hitches with his thumb out.'),
    b('ignored', 'Same as the last one. No lifts', 'He bounces along the pavement in long slow hops.'),
    b('missed', 'Close pass. I felt the gravity', 'He floats a metre off the road, tethered to a parking meter.'),
    b('hit', 'The helmet was a deposit', 'The helmet rolls down the centre line with its visor lamp on.'),
    b('any', 'My ride is here. Do not look up', 'A column of white light on the road ahead and one boot left in it.')] },
  { id: 'fridge', name: 'Ines and the fridge', thing: 'a fridge on a skateboard', beats: [
    b('start', 'It was free. Do not ask', 'Someone steers an open fridge down the lane, its light on.'),
    b('missed', 'Good. There is a lasagne in there', 'The fridge rolls alone, door swinging, them sprinting after it.'),
    b('hit', 'The lasagne. The actual lasagne', 'Bottles and jars skid across every lane edge, the door lamp spinning.'),
    b('ignored', 'You could have said hello to us', 'They and the fridge wait at a bus stop, both lit from inside.'),
    b('any', 'We are home. Somebody should be', 'The fridge stands plugged in at an open front door with a warm hall behind.')] },
  { id: 'you', name: 'The other driver', thing: 'your car, a few minutes older', beats: [
    b('start', 'Do not take the next one', 'Your own car passes going the other way with one headlight.'),
    b('ignored', 'I did not listen either', 'The same car sits on the hard shoulder, steaming, hazards blinking.'),
    b('missed', 'You are better at this than I was', 'It runs beside you in your exact line, half a second behind.'),
    b('hit', 'That is where the dent came from', 'It pulls away with a fresh dent matching the side you struck.'),
    b('any', 'Made it. Do not ask where', 'Your car parked in a lit driveway, engine ticking, nobody inside.')] },
];

// ---------- round two ----------
// TRIP[mood] -> what a wrecked head says to itself. mood: up | peak | down | next.
export const TRIP = {
  up: [
    'the lights like you', 'you have never driven better', 'every green is yours', 'your hands know things', 'this is the good part', 'nobody is faster than this',
    'the bass is in the wheel', 'you could drive to the sea', 'that gap was made for you', 'you love everyone on this road', 'the car agrees', 'tonight is going very well',
    'you are so awake', 'remember this. you will not', 'why did you ever walk', 'the city is clapping',
  ],
  peak: [
    'the road is breathing in', 'your hands are far away', 'which one is the real lane', 'you can hear the red', 'that lamp said your name', 'time went round the back',
    'you are the car now', 'do not look at the moon', 'two hearts. one is the engine', 'the windows are looking back', 'blink one eye at a time', 'you passed yourself just now',
    'how long has this been a song', 'the lines are coming up to meet you', 'something is in the back seat', 'if you stop it all stops', 'keep the lit one. only the lit one',
  ],
  down: [
    'it is cold in here', 'your mouth tastes of coins', 'that was not as clever as it felt', 'you were loud all night', 'you owe someone an apology', 'the sun is going to see this',
    'you miss her. that is all this is', 'nobody asked you to stay', 'your hands are shaking', 'mum was still up', 'you could have called a cab', 'it was not a good song',
    'you do not even like them', 'one of these days you will not', 'the car smells of last year', 'just get home', 'drink the water. all of it',
  ],
  next: [
    'someone hands you another', 'it was free. that is the problem', 'one more, says a stranger', 'you say no while taking it', 'a toast. to what', 'the glass finds you',
    'she says it is mostly ice', 'it is not mostly ice', 'for the road, he says. this road', 'you were nearly fine', 'here we go again', 'the floor tilts politely',
    'this one tastes of purple', 'nobody knows what is in it', 'your future self says no', 'your present self says cheers',
  ],
};

// DICE['a-b'] (a <= b) -> the announcement for that roll on the strip. The total comes first.
export const DICE = {
  '1-1': 'Two. Snake eyes. Of course', '1-2': 'Three. Cabs, coming at you', '1-3': 'Four. The house dropped its chips', '1-4': 'Five. The traffic had feathers',
  '1-5': 'Six. Bottle service. All of it', '1-6': 'Seven. Money. Do not stop for it', '2-2': 'Four. You brought two friends. You', '2-3': 'Five. A wedding. Not yours',
  '2-4': 'Six. The mountain woke up angry', '2-5': 'Seven. The blimp is being generous', '2-6': 'Eight. Police would like a word', '3-3': 'Six. It pulled its own lever',
  '3-4': 'Seven. Finally. Do not waste it', '3-5': 'Eight. Pick a card. Dodge it', '3-6': 'Nine. The late show is loose', '4-4': 'Eight. Your car can hop. Why',
  '4-5': 'Nine. Ice buckets. Mind your knees', '4-6': 'Ten. Somebody opened the cages', '5-5': 'Ten. All you touch is gold', '5-6': 'Eleven. Visitors. Act normal',
  '6-6': 'Twelve. Boxcars. Actual cars',
};

// HUD[key] -> the friend in the passenger seat. Max 24 characters.
export const HUD = {
  close: ['Close', 'Cosy', 'He felt that', 'Too smooth', 'Threaded it', 'I saw his eyebrows', 'Mm. Fine'],
  thin: ['Paper thin', 'Kissed it', 'I have left my body', 'My side. MY side', 'You took his paint', 'Do that never', 'Again. No. Again'],
  headon: ['Head-on. Almost', 'Wrong way, you or him', 'I saw his fillings', 'He is praying', 'We nearly met him', 'Tell my mum', 'Lovely. Horrible'],
  blink: ['You did not blink', 'You maniac', 'He blinked. You did not', 'I love you. Never again', 'Ice in your veins', 'That was unwell', 'Stone cold idiot'],
  drift: ['Sideways, nice', 'Wrong window view', 'I can see behind us', 'Tyres are optional', 'You meant that', 'My kebab moved', 'Lean with it'],
  air: ['No wheels', 'We are flying', 'My stomach stayed', 'Land it. Please', 'Is this legal', 'Goodbye, road', 'Hang time'],
  pileup: ['Pile-up', 'Look what you started', 'Everyone is joining in', 'Do not look back', 'That was not us', 'Domino night', 'Insurance weeps'],
  overhead: ['Over your head', 'Duck', 'That was a car. Up', 'Roof. ROOF', 'Parting of the hair', 'Did it just fly', 'Keep your head down'],
  smash: ['Smash', 'He had that coming', 'Straight through', 'Sorry, whoever', 'That was expensive', 'You did not even slow', 'Bits everywhere'],
  scrape: ['Scrape', 'There goes the paint', 'Sparks on my side', 'Kerb says hello', 'That is a deposit gone', 'You rubbed it', 'Ow. The car. Ow'],
  crash: ['That was a car.', 'Sorry. Sorry. Sorry.', 'You are fine. Fine.', 'Did anyone see that', 'I bit my tongue', 'Check your teeth', 'We live. Somehow', 'Drive. Just drive'],
  banked: ['Banked', 'Pocketed', 'Sensible. Weird', 'In the sock', 'Safe, for once', 'Look at you, saving', 'Got it. Hide it'],
  lost: ['Lost it', 'Gone', 'Had it. Had it', 'You clown', 'There goes rent', 'I did say bank', 'Poof'],
  lucky: ['Somehow', 'No way', 'You jammy sod', 'The dice like you', 'Undeserved', 'Who did you pay', 'Ha. Typical'],
  jackpot: ['Jackpot', 'We are rich til nine', 'Shut up. SHUT UP', 'Buy me breakfast', 'Do not tell anyone', 'The big one', 'Retire. Right now'],
};

// ---------- the morning after (hook.js) ----------
// MORNING[what](name or number) -> caption under a photo you do not remember taking. Max about 44 characters.
export const MORNING = {
  thing: n => [`There was a ${n}. Everyone agrees`, `You waved at the ${n}`, `Nobody can explain the ${n}`, `The ${n} was not your idea. You say`, `You asked the ${n} for directions`, `This ${n} is now a family friend`, `Before the ${n}. After the ${n} is worse`, `You told the ${n} everything`, `Somebody is missing a ${n}`, `Why is there a ${n}`, `You promised the ${n} a lift`, `The ${n} had right of way`],
  odd: n => [`The ${n}. You were not imagining it`, `So the ${n} was real`, `You blamed the drink. It was the ${n}`, `Two people saw the ${n}. You are one`],
  hit: n => [`Late ${n}`, `The ${n}, briefly`, `You owe someone a ${n}`, `Ex ${n}`],
  headon: () => ['He was also going home', 'His face. You remember his face', 'One of you was in the wrong lane', 'You have met. Very quickly', 'He still thinks about you'],
  blink: () => ['You did not move. Why did you not move', 'You won this. Nobody clapped', 'Do not show this one to your mum', 'He blinked. It is in the photo'],
  over: () => ['That is a car. That is the sky', 'You looked up. Good call', 'Cars were doing this all night', 'It had somewhere to be', 'Under it. You went under it'],
  crash: () => ['This is where the noise came from', 'The insurance will want this one', 'You said you were fine', 'It was already like that', 'Who took this. Who was in the car', 'The dent, day one'],
  fast: v => [`${v} km/h. The sign said 50`, `${v}. You thought you were parking`, `${v} km/h, looking for your street`, `${v}. That is a small plane`],
  drop: () => ['Everybody put their hands up. You were driving', 'This is the bit you kept shouting about', 'The song. THE song', 'You will hum this until Thursday', 'The whole street knew the words'],
  dragon: () => ['Nobody will believe this one', 'You were eaten. It is in the photos', 'It had very clean teeth', 'You left a review'],
  air: () => ['No wheels in this one', 'You could see your house from here', 'The car has never said thank you', 'Gravity, on its break'],
  cops: () => ['You told them it was a rental', 'He only wanted a chat', 'They are in most of the photos', 'You waved. Do not wave'],
  best: v => [`${v} km without touching anything. Who drove`, `${v} km. The furthest you have ever behaved`, `Proof. ${v} km, not a scratch`],
  scene: s => [s],
  see: s => [s],
  dice: s => [s],
  place: n => [`${n}. You do not know anyone in ${n}`, `You were in ${n}. Apparently`, `${n}, for some reason`, `You tried to move to ${n}`],
};
// MOVED[move] -> what the thing was doing, for the list
export const MOVED = { drop: 'came down on a parachute', hail: 'fell like rain', roll: 'rolled past', tow: 'was being towed', spill: 'fell off a truck', cross: 'crossed the road', swing: 'swung from a crane', balloons: 'left by balloon', lob: 'was thrown over you', tower: 'stood in a tower', dominoes: 'fell like dominoes', honour: 'lined up to see you off', geyser: 'came up through the road', burst: 'came out of a window', orbit: 'circled you', conga: 'formed a line behind you', hats: 'sat on everyone\'s roof', skins: 'replaced the traffic', escort: 'drove next to you', overtake: 'overtook you', wheel: 'went round on a big wheel', juggle: 'was being juggled', pour: 'was poured off a roof', meteor: 'came from space', fight: 'was in a fight', dig: 'climbed out of the ground', platoon: 'marched', hopscotch: 'played hopscotch', float: 'floated over the roofs', holo: 'was a projection', parade: 'had a parade', flock: 'flew south', peek: 'looked round a building', monorail: 'took the train', ring: 'jumped through fire', heap: 'was in a heap', climb: 'climbed the building', bait: 'was left out for something', comets: 'went over, burning', queue: 'queued', carousel: 'rode the carousel' };
export const CAME = { giant: 'Enormous', tiny: 'Tiny', gold: 'Gold', light: 'Made of light', burning: 'On fire', ghost: 'Not really there', neon: 'Neon', disco: 'Mirrored', chrome: 'Chrome', oil: 'Oily', ice: 'Frozen', shadow: 'A shadow', glitch: 'Glitching', swarm: 'Every single one', trio: 'In threes', slow: 'In slow motion', fast: 'In a hurry', beat: 'On the beat', chased: 'Chased by police' };
// OWED[person] -> what you promised them last night, in order. hook.js knows how each is counted
export const OWED = {
  groom: ['Drive until you find her. 8 km', 'Test the catering. Hit 4 things you can eat', 'Ask in 12 different cities', 'Get the ring to the drop. Not a scratch', 'Drive like the cake is on the bonnet. 12 km clean'],
  sofa: ['Look where you are going. 20 close ones', 'Keep off his furniture. 4 km without a touch', 'Say hello to 25 big heavy things', 'Squeeze past 12 buses. He liked the bus', 'Stay awake for him. 60 km'],
  cop: ['Lose him once. For the paperwork', 'Show his camera # km/h', 'Point out 10 people going the wrong way', 'Lose him 3 more times. He needs the exercise', 'He says wheels stay down. 25 seconds up'],
  taxi: ['Scare 30 of his colleagues', 'The scenic route. 40 seconds sideways', 'Let him sleep. 6 km without a touch', 'Tip him. Bank 5,000 in one go', 'Drive his shift. 80 km'],
  piano: ['Change lanes on the beat. 8 in a row', 'Stay for 4 drops', 'Hold a long note. 2 minutes on the boost', 'On the beat again. 16 in a row', 'Stay for 15 drops. She has more'],
  goat: ['Count the animals for him. 8', 'Take the goat to 20 cities', 'Do not blink. Goats do not. 3 times', 'Count them again. 25', 'Keep his goat calm. 9 km without a touch'],
  bride: ['If anyone asks, you were going #', 'Keep your foot down. 4 minutes, all told', 'Go under 5 cars. Cars fly now', 'Lose the photographer. 40 very close ones', 'Take her as far as it goes. 120 km'],
  courier: ['Deliver 8 things. At speed', 'Deliver to 30 cities', 'Take 60 red lights. He takes them all', 'Deliver 40 things', 'Nothing broken this time. 14 km without a touch'],
  dj: ['Do not leave before the drop. 3 of them', 'Chain 12 in a row. He is counting', 'Arrive at the drop without a scratch. 3 times', 'Take 150 red lights', 'Chain 30 in a row. He will stop the music'],
  aunt: ['Drive nicely. 2 km without a touch', 'Wave at 15 people going the wrong way', 'See 4 of the big ones. She will want details', 'Drive nicely. 7 km', 'Bring photos. 40 of them'],
  bouncer: ['Get in. 25 close ones, shoes on', 'Get thrown out. Fly for 12 seconds', 'He counts heads. 60 close ones', 'Roll the dice 6 times. He is not allowed', 'Not tonight. 20 km without a touch'],
  astronaut: ['Leave the ground. 4 seconds, all told', 'Find 10 things that should not be there', 'Reach # km/h. It is not space yet', 'Leave the ground properly. 60 seconds', 'Go the distance. 240 km'],
  fridge: ['Find 6 things you can eat', 'Mind the fridge. 3 km without a touch', 'Sideways, so the milk mixes. 90 seconds', 'Find 20 more things to eat', 'See 12 of the big ones'],
  you: ['Beat yourself. One new best without a touch', 'Do not blink 6 times. You did not', 'Beat yourself 3 more times', 'Hit 60 things. You did', 'Make it to 40 drops'],
};
export const KEPT = ['You kept that one', 'That is one promise kept', 'Look at you', 'You actually did it', 'They will tell people', 'Nobody expected that'];

const last = {};
export function mate(k) { const a = HUD[k]; let i = Math.random() * a.length | 0; if (i === last[k]) i = (i + 1) % a.length; last[k] = i; return a[i]; }
