// Generated from the real town config (other-systems/town/config). Orders, Gate and live
// details removed; a few lines reworded for a public page.
export const TOWN = {
 "types": [
  {
   "id": "telegraph-office",
   "sprite": "town/sprites/telegraph-office.svg",
   "w": 220,
   "h": 260,
   "sign": {
    "x": 46,
    "y": 128,
    "w": 118,
    "h": 22
   },
   "division": "Watchtower",
   "component": "The Watcher",
   "about": "Receives every message on the wire and writes reports. Can't arrest anyone.",
   "may": [
    "Read every event on the wire",
    "Write reports for town hall"
   ],
   "mayNot": [
    "Act on anything",
    "Send signals to the jail"
   ]
  },
  {
   "id": "sheriffs-office",
   "sprite": "town/sprites/sheriffs-office.svg",
   "w": 260,
   "h": 220,
   "sign": {
    "x": 56,
    "y": 32,
    "w": 148,
    "h": 30
   },
   "division": "Watchtower",
   "component": "Nightwatch",
   "about": "Watches the town and raises the alarm.",
   "may": [
    "Watch every building and worker",
    "Raise alerts",
    "Signal the jail"
   ],
   "mayNot": [
    "Lock anything up itself",
    "Use AI to decide"
   ]
  },
  {
   "id": "jail",
   "sprite": "town/sprites/jail.svg",
   "w": 220,
   "h": 200,
   "sign": {
    "x": 62,
    "y": 58,
    "w": 96,
    "h": 22
   },
   "division": "Watchtower",
   "component": "Warden",
   "about": "Locks things up. Only town hall can let them out.",
   "may": [
    "Pause, isolate or stop any building or worker",
    "Keep a snapshot as evidence"
   ],
   "mayNot": [
    "Let anything out",
    "Grant or restore access",
    "Act without a signal from the sheriff"
   ]
  },
  {
   "id": "mine-office",
   "sprite": "town/sprites/mine-office.svg",
   "w": 200,
   "h": 220,
   "sign": {
    "x": 40,
    "y": 70,
    "w": 120,
    "h": 20
   },
   "division": "Coalmine",
   "component": "The Manager",
   "about": "Takes orders and plans the work. Asks for tools, never hands them out.",
   "may": [
    "Take objectives",
    "Plan tasks",
    "Ask the trading post for tools"
   ],
   "mayNot": [
    "Hand out tools or keys",
    "Approve its own plans",
    "Start miners directly"
   ]
  },
  {
   "id": "foremans-shack",
   "sprite": "town/sprites/foremans-shack.svg",
   "w": 160,
   "h": 150,
   "sign": {
    "x": 30,
    "y": 62,
    "w": 100,
    "h": 16
   },
   "division": "Coalmine",
   "component": "The Foreman",
   "about": "Sends crews in, watches the clock and the budget, calls them out.",
   "may": [
    "Start and stop miners",
    "Enforce time and spend budgets",
    "Retry stalled jobs"
   ],
   "mayNot": [
    "Give anyone more access",
    "Use AI to decide"
   ]
  },
  {
   "id": "mine-entrance",
   "sprite": "town/sprites/mine-entrance.svg",
   "w": 280,
   "h": 220,
   "sign": {
    "x": 106,
    "y": 58,
    "w": 68,
    "h": 18
   },
   "division": "Coalmine",
   "component": "The Mine",
   "about": "Where the work happens, out of sight. Miners go in with one job each.",
   "may": [
    "Give each miner its own sealed workspace",
    "Remove workspaces when a job ends"
   ],
   "mayNot": [
    "Let miners reach each other",
    "Let miners reach the law or town hall"
   ]
  },
  {
   "id": "trading-post",
   "sprite": "town/sprites/trading-post.svg",
   "w": 280,
   "h": 210,
   "sign": {
    "x": 62,
    "y": 32,
    "w": 156,
    "h": 30
   },
   "division": "Coalmine",
   "component": "The Broker",
   "about": "The only place to get tools. Ask at the counter; no counter, no tools.",
   "may": [
    "Hand out only the tools on a job's list",
    "Add keys on the way out",
    "Record every request"
   ],
   "mayNot": [
    "Give keys to miners",
    "Change its own list",
    "Fall back to direct access if it closes"
   ]
  },
  {
   "id": "rail-depot",
   "sprite": "town/sprites/rail-depot.svg",
   "w": 360,
   "h": 200,
   "sign": {
    "x": 110,
    "y": 74,
    "w": 140,
    "h": 22
   },
   "division": "Coalmine",
   "component": "The Depot",
   "about": "Finished loads wait on the platform for inspection before they ship.",
   "may": [
    "Store each miner's output in its own slot",
    "Hold loads until reviewed"
   ],
   "mayNot": [
    "Run anything",
    "Ship a load without review"
   ]
  },
  {
   "id": "town-hall",
   "sprite": "town/sprites/town-hall.svg",
   "w": 300,
   "h": 280,
   "sign": {
    "x": 92,
    "y": 170,
    "w": 116,
    "h": 22
   },
   "division": "Operator",
   "component": "Town Hall",
   "about": "Where decisions are made: the operator's desk. Everything in town that waits on a human lands here, oldest first. The only place that can let anything out of jail.",
   "may": [
    "Approve or send back what waits for review, in any building",
    "Stop, pause or cut any building",
    "Let things out of jail (with a second check)"
   ],
   "mayNot": [
    "Grant new tools, limits or rules from the town (those stay at the terminal)"
   ]
  },
  {
   "id": "newspaper-office",
   "sprite": "town/sprites/newspaper-office.svg",
   "w": 240,
   "h": 236,
   "sign": {
    "x": 40,
    "y": 28,
    "w": 160,
    "h": 32
   },
   "division": "Other Systems",
   "component": "The Press",
   "about": "The newspaper office: a staff that turns the operator's ideas into short videos. AI proposes and writes, code checks every piece, and nothing goes out until the operator approves it.",
   "may": [
    "Pick stories only from the operator's ideas list",
    "Write and print stories in the formats it already has",
    "Proof every story by fixed rules before it goes out",
    "Put every change on the wire"
   ],
   "mayNot": [
    "Invent its own stories (its ideas reach the operator as suggestions)",
    "Send out anything that failed the proof",
    "Go over its daily and weekly run limits",
    "Change its own rules or presses",
    "Reach the law or the mine"
   ]
  },
  {
   "id": "theater",
   "sprite": "town/sprites/theater.svg",
   "w": 240,
   "h": 236,
   "sign": {
    "x": 44,
    "y": 26,
    "w": 152,
    "h": 30
   },
   "division": "Other Systems",
   "component": "The Theater",
   "about": "The Press's screening room. Every video plays here first and is checked before the operator watches it. Nothing leaves until the operator approves it.",
   "may": [
    "Render each approved video in a headless browser",
    "Check every video (size, length, not blank, not frozen) before it shows",
    "Take the operator's verdict: approve, or deny with notes"
   ],
   "mayNot": [
    "Show a video that failed its checks as ready",
    "Send anything out on its own",
    "Change a verdict once it is given",
    "Reach the internet while it renders"
   ]
  },
  {
   "id": "empty-lot",
   "sprite": "town/sprites/empty-lot.svg",
   "w": 220,
   "h": 120,
   "sign": {
    "x": 70,
    "y": 20,
    "w": 80,
    "h": 22
   },
   "division": "Other Systems",
   "component": "Empty lot",
   "about": "Room for a new establishment. Other systems get built here.",
   "may": [
    "Host a new establishment"
   ],
   "mayNot": [
    "Reach the law or the mine except through defined interfaces"
   ]
  }
 ],
 "props": [
  {
   "id": "lantern",
   "sprite": "town/sprites/lantern.svg",
   "w": 60,
   "h": 150,
   "name": "Street lantern",
   "about": "Carries a building's status at night."
  },
  {
   "id": "telegraph-pole",
   "sprite": "town/sprites/telegraph-pole.svg",
   "w": 80,
   "h": 200,
   "top": 18,
   "name": "Telegraph pole",
   "about": "The event system: wires run between every building."
  },
  {
   "id": "water-tower",
   "sprite": "town/sprites/water-tower.svg",
   "w": 140,
   "h": 220,
   "name": "Water tower",
   "about": "Landmark at the edge of town."
  },
  {
   "id": "windmill",
   "sprite": "town/sprites/windmill.svg",
   "w": 120,
   "h": 230,
   "name": "Windmill",
   "about": "Pumps water for the town."
  },
  {
   "id": "ore-cart",
   "sprite": "town/sprites/ore-cart.svg",
   "w": 120,
   "h": 80,
   "name": "Ore cart",
   "about": "Carries a finished load from the mine to the depot."
  },
  {
   "id": "tree",
   "sprite": "town/sprites/tree.svg",
   "w": 120,
   "h": 160,
   "name": "Cottonwood",
   "about": ""
  },
  {
   "id": "rocks",
   "sprite": "town/sprites/rocks.svg",
   "w": 100,
   "h": 50,
   "name": "Rocks",
   "about": ""
  }
 ],
 "town": {
  "_comment": "THE TOWN LAYOUT. Move a building: change its lot. Rename: change its sign. Remove: delete its line. Add: put a building type on a free lot. Lots sit on the north or south side of main street; x is the left edge in town pixels.",
  "name": "The Citadel",
  "world": {
   "w": 3600,
   "h": 1500,
   "scale": 1.4,
   "street": {
    "top": 660,
    "bottom": 820
   },
   "rows": {
    "north": 668,
    "south": 1004
   }
  },
  "lots": [
   {
    "id": "N1",
    "row": "north",
    "x": 120
   },
   {
    "id": "N2",
    "row": "north",
    "x": 470
   },
   {
    "id": "N3",
    "row": "north",
    "x": 870
   },
   {
    "id": "N4",
    "row": "north",
    "x": 1230
   },
   {
    "id": "N5",
    "row": "north",
    "x": 2060
   },
   {
    "id": "N6",
    "row": "north",
    "x": 2390
   },
   {
    "id": "N7",
    "row": "north",
    "x": 2700
   },
   {
    "id": "S1",
    "row": "south",
    "x": 140
   },
   {
    "id": "S2",
    "row": "south",
    "x": 640
   },
   {
    "id": "S3",
    "row": "south",
    "x": 1090
   },
   {
    "id": "S4",
    "row": "south",
    "x": 1450
   },
   {
    "id": "S5",
    "row": "south",
    "x": 2250
   }
  ],
  "buildings": [
   {
    "id": "telegraph",
    "type": "telegraph-office",
    "lot": "N1",
    "sign": "TELEGRAPH"
   },
   {
    "id": "sheriff",
    "type": "sheriffs-office",
    "lot": "N2",
    "sign": "SHERIFF"
   },
   {
    "id": "jail",
    "type": "jail",
    "lot": "N3",
    "sign": "JAIL"
   },
   {
    "id": "lot-4",
    "type": "empty-lot",
    "lot": "N4",
    "sign": "FOR SALE"
   },
   {
    "id": "mine-office",
    "type": "mine-office",
    "lot": "N5",
    "sign": "MINE OFFICE"
   },
   {
    "id": "foreman",
    "type": "foremans-shack",
    "lot": "N6",
    "sign": "FOREMAN"
   },
   {
    "id": "mine",
    "type": "mine-entrance",
    "lot": "N7",
    "sign": "NO. 1"
   },
   {
    "id": "town-hall",
    "type": "town-hall",
    "lot": "S1",
    "sign": "TOWN HALL"
   },
   {
    "id": "trading-post",
    "type": "trading-post",
    "lot": "S2",
    "sign": "TRADING POST"
   },
   {
    "id": "press",
    "type": "newspaper-office",
    "lot": "S3",
    "sign": "THE PRESS"
   },
   {
    "id": "theater",
    "type": "theater",
    "lot": "S4",
    "sign": "THEATER"
   },
   {
    "id": "depot",
    "type": "rail-depot",
    "lot": "S5",
    "sign": "DEPOT"
   }
  ],
  "areas": [
   {
    "id": "law",
    "name": "The Law",
    "x": 760,
    "y": 560
   },
   {
    "id": "main",
    "name": "Main Street",
    "x": 1150,
    "y": 800
   },
   {
    "id": "mine",
    "name": "The Mine",
    "x": 2620,
    "y": 640
   }
  ],
  "props": [
   {
    "type": "tree",
    "x": 30,
    "base": 640
   },
   {
    "type": "water-tower",
    "x": 1650,
    "base": 664
   },
   {
    "type": "windmill",
    "x": 1850,
    "base": 664
   },
   {
    "type": "tree",
    "x": 1960,
    "base": 640
   },
   {
    "type": "telegraph-pole",
    "x": 60,
    "base": 652
   },
   {
    "type": "telegraph-pole",
    "x": 450,
    "base": 652
   },
   {
    "type": "telegraph-pole",
    "x": 850,
    "base": 652
   },
   {
    "type": "telegraph-pole",
    "x": 1210,
    "base": 652
   },
   {
    "type": "telegraph-pole",
    "x": 1620,
    "base": 652
   },
   {
    "type": "telegraph-pole",
    "x": 2020,
    "base": 652
   },
   {
    "type": "telegraph-pole",
    "x": 2420,
    "base": 652
   },
   {
    "type": "lantern",
    "x": 330,
    "base": 836
   },
   {
    "type": "lantern",
    "x": 760,
    "base": 836
   },
   {
    "type": "lantern",
    "x": 1190,
    "base": 836
   },
   {
    "type": "lantern",
    "x": 1620,
    "base": 836
   },
   {
    "type": "lantern",
    "x": 2050,
    "base": 836
   },
   {
    "type": "ore-cart",
    "x": 2730,
    "base": 900
   },
   {
    "type": "rocks",
    "x": 1880,
    "base": 1060
   },
   {
    "type": "rocks",
    "x": 3200,
    "base": 1110
   },
   {
    "type": "tree",
    "x": 30,
    "base": 1130
   },
   {
    "type": "tree",
    "x": 1950,
    "base": 1150
   },
   {
    "type": "tree",
    "x": 3350,
    "base": 1160
   },
   {
    "type": "rocks",
    "x": 980,
    "base": 1120
   }
  ]
 }
};
