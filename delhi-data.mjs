// Delhi airport (DEL) data: T1, T2, T3. Collected 13 Dec 2026.
// REAL (from sources): outlet names, where they are, menu items and prices (newdelhiairport.in outlet pages),
//   lounge names, locations, hours and walk-in prices (Delhi Airport / Priority Pass, via travelshifu.com).
// DEMO / ESTIMATED (not published anywhere): spaces left in lounges, prep times, walking times to gates,
//   loyalty points and tier discounts. The data sheet marks every column as real or demo.
export const DELHI = {
 "outlets": [
  {
   "id": "O01",
   "name": "@café",
   "terminals": [
    "T3"
   ],
   "locations": [
    "T3 Arrivals",
    "T3 Departures"
   ],
   "departureAreas": [
    "T3 Departures (dom/intl not stated)"
   ],
   "category": "Cafe",
   "menuItemsListed": 0,
   "hasVegFood": null,
   "source": "newdelhiairport.in (outlet page)"
  },
  {
   "id": "O02",
   "name": "Costa Coffee",
   "terminals": [
    "T2",
    "T3"
   ],
   "locations": [
    "T2 Domestic Departure",
    "T2 SHA",
    "T3 Departures",
    "T3 Domestic Departures",
    "T3 International Arrivals",
    "T3 International Departures",
    "T3 Arrivals"
   ],
   "departureAreas": [
    "T2 Departures",
    "T3 Departures (dom/intl not stated)",
    "T3 Domestic departures",
    "T3 International departures"
   ],
   "category": "Coffee shop",
   "menuItemsListed": 7,
   "hasVegFood": true,
   "source": "newdelhiairport.in (outlet page)"
  },
  {
   "id": "O03",
   "name": "Curry Kitchen",
   "terminals": [
    "T3"
   ],
   "locations": [
    "T3 International Departures",
    "T3 Domestic Arrivals"
   ],
   "departureAreas": [
    "T3 International departures"
   ],
   "category": "Quick service",
   "menuItemsListed": 7,
   "hasVegFood": true,
   "source": "newdelhiairport.in (outlet page)"
  },
  {
   "id": "O04",
   "name": "Dilli Streat",
   "terminals": [
    "T3"
   ],
   "locations": [
    "T3 Arrivals",
    "T3 Domestic Arrivals",
    "T3 Domestic Departures",
    "T3 International Departures"
   ],
   "departureAreas": [
    "T3 Domestic departures",
    "T3 International departures"
   ],
   "category": "Quick service",
   "menuItemsListed": 6,
   "hasVegFood": true,
   "source": "newdelhiairport.in (outlet page)"
  },
  {
   "id": "O05",
   "name": "Dominos",
   "terminals": [
    "T1",
    "T3"
   ],
   "locations": [
    "T1 Departure Food court",
    "T1 Domestic Departure, Level 5 Food Court",
    "T3 Domestic Departures",
    "T3 International Arrivals",
    "T3 International Departures"
   ],
   "departureAreas": [
    "T1 Departures",
    "T3 Domestic departures",
    "T3 International departures"
   ],
   "category": "Quick service",
   "menuItemsListed": 5,
   "hasVegFood": true,
   "source": "newdelhiairport.in (outlet page)"
  },
  {
   "id": "O06",
   "name": "KFC",
   "terminals": [
    "T1",
    "T2",
    "T3"
   ],
   "locations": [
    "T1 Departure Food court",
    "T2 Domestic Departure",
    "T3 Domestic Departures",
    "T3 International Arrivals",
    "T3 International Departures",
    "T3 Arrivals"
   ],
   "departureAreas": [
    "T1 Departures",
    "T2 Departures",
    "T3 Domestic departures",
    "T3 International departures"
   ],
   "category": "Quick service",
   "menuItemsListed": 4,
   "hasVegFood": true,
   "source": "newdelhiairport.in (outlet page)"
  },
  {
   "id": "O07",
   "name": "Masala Twist",
   "terminals": [
    "T3"
   ],
   "locations": [
    "T3 Departures",
    "T3 International Departures"
   ],
   "departureAreas": [
    "T3 Departures (dom/intl not stated)",
    "T3 International departures"
   ],
   "category": "Quick service",
   "menuItemsListed": 7,
   "hasVegFood": true,
   "source": "newdelhiairport.in (outlet page)"
  },
  {
   "id": "O08",
   "name": "McDonalds",
   "terminals": [
    "T1",
    "T3"
   ],
   "locations": [
    "T1 Departure Food court",
    "T1 Domestic Departure, Food Court",
    "T3 Domestic Departures",
    "T3 International Departures"
   ],
   "departureAreas": [
    "T1 Departures",
    "T3 Domestic departures",
    "T3 International departures"
   ],
   "category": "Quick service",
   "menuItemsListed": 0,
   "hasVegFood": null,
   "source": "newdelhiairport.in (outlet page)"
  },
  {
   "id": "O09",
   "name": "Pizza Hut Express",
   "terminals": [
    "T2"
   ],
   "locations": [
    "T2 Departures"
   ],
   "departureAreas": [
    "T2 Departures"
   ],
   "category": "Quick service",
   "menuItemsListed": 5,
   "hasVegFood": true,
   "source": "newdelhiairport.in (outlet page)"
  },
  {
   "id": "O10",
   "name": "Starbucks",
   "terminals": [
    "T1",
    "T3"
   ],
   "locations": [
    "T1 Departure Bus Gates",
    "T1 Departure Food court",
    "T1 Domestic Departure, Level 1, Gates",
    "T1 Domestic Departure, Food Court",
    "T3 Domestic Arrivals",
    "T3 Domestic Departures",
    "T3 International Departures"
   ],
   "departureAreas": [
    "T1 Departures",
    "T3 Domestic departures",
    "T3 International departures"
   ],
   "category": "Coffee shop",
   "menuItemsListed": 0,
   "hasVegFood": null,
   "source": "newdelhiairport.in (outlet page)"
  },
  {
   "id": "O11",
   "name": "Subway",
   "terminals": [
    "T1",
    "T2",
    "T3"
   ],
   "locations": [
    "T1 Departure Food court",
    "T1 Domestic Departure, Level 5 Food Court",
    "T2 Departures",
    "T3 Arrivals",
    "T3 Domestic Arrivals",
    "T3 Domestic Departures",
    "T3 International Departures"
   ],
   "departureAreas": [
    "T1 Departures",
    "T2 Departures",
    "T3 Domestic departures",
    "T3 International departures"
   ],
   "category": "Quick service",
   "menuItemsListed": 4,
   "hasVegFood": true,
   "source": "newdelhiairport.in (outlet page)"
  },
  {
   "id": "O12",
   "name": "Vaango",
   "terminals": [
    "T3"
   ],
   "locations": [
    "T3 Domestic Arrivals",
    "T3 International Arrivals",
    "T3 Arrivals"
   ],
   "departureAreas": [],
   "category": "Quick service",
   "menuItemsListed": 6,
   "hasVegFood": true,
   "source": "newdelhiairport.in (outlet page)"
  },
  {
   "id": "O13",
   "name": "Ile Bar",
   "terminals": [
    "T3"
   ],
   "locations": [
    "T3 International Arrivals",
    "T3 International Departures",
    "T3 Arrivals"
   ],
   "departureAreas": [
    "T3 International departures"
   ],
   "category": "Cafe & bar",
   "menuItemsListed": 0,
   "hasVegFood": null,
   "source": "newdelhiairport.in (outlet page)"
  },
  {
   "id": "O14",
   "name": "Cafeccino",
   "terminals": [
    "T1",
    "T3"
   ],
   "locations": [
    "T1 Arrivals",
    "T1 Domestic Departure, Gate No 17",
    "T3 Departures",
    "T3 Domestic Departures",
    "T3 International Departures"
   ],
   "departureAreas": [
    "T1 Departures",
    "T3 Departures (dom/intl not stated)",
    "T3 Domestic departures",
    "T3 International departures"
   ],
   "category": "Coffee shop",
   "menuItemsListed": 6,
   "hasVegFood": true,
   "source": "newdelhiairport.in (outlet page)"
  },
  {
   "id": "O15",
   "name": "Punjabi Kulfi",
   "terminals": [
    "T3"
   ],
   "locations": [
    "T3 Domestic Departures",
    "T3 International Departures"
   ],
   "departureAreas": [
    "T3 Domestic departures",
    "T3 International departures"
   ],
   "category": "Dessert",
   "menuItemsListed": 0,
   "hasVegFood": null,
   "source": "newdelhiairport.in (outlet page)"
  },
  {
   "id": "O16",
   "name": "The Irish House",
   "terminals": [
    "T3"
   ],
   "locations": [
    "T3 International Departures"
   ],
   "departureAreas": [
    "T3 International departures"
   ],
   "category": "Casual dining & bar",
   "menuItemsListed": 4,
   "hasVegFood": true,
   "source": "newdelhiairport.in (outlet page)"
  },
  {
   "id": "O17",
   "name": "Bercos",
   "terminals": [
    "T3"
   ],
   "locations": [
    "T3 International Departures",
    "T3 International SHA"
   ],
   "departureAreas": [
    "T3 International departures"
   ],
   "category": "Casual dining",
   "menuItemsListed": 0,
   "hasVegFood": null,
   "source": "newdelhiairport.in (outlet page)"
  },
  {
   "id": "O18",
   "name": "Flying Bites",
   "terminals": [
    "T1"
   ],
   "locations": [
    "T1 Domestic Departure, Gate No 20"
   ],
   "departureAreas": [
    "T1 Departures"
   ],
   "category": "Quick service",
   "menuItemsListed": 6,
   "hasVegFood": true,
   "source": "newdelhiairport.in (outlet page)"
  },
  {
   "id": "O19",
   "name": "Tiffin Express",
   "terminals": [
    "T2"
   ],
   "locations": [
    "T2 Departures"
   ],
   "departureAreas": [
    "T2 Departures"
   ],
   "category": "Quick service",
   "menuItemsListed": 0,
   "hasVegFood": null,
   "source": "newdelhiairport.in (outlet page)"
  },
  {
   "id": "O20",
   "name": "Urban Food Market",
   "terminals": [
    "T3"
   ],
   "locations": [
    "T3"
   ],
   "departureAreas": [
    "T3 Not stated"
   ],
   "category": "Food court",
   "menuItemsListed": 0,
   "hasVegFood": null,
   "source": "newdelhiairport.in (outlet page)"
  },
  {
   "id": "O21",
   "name": "Chaayos",
   "terminals": [
    "T2",
    "T3"
   ],
   "locations": [
    "T2 Departures",
    "T3 Arrivals"
   ],
   "departureAreas": [
    "T2 Departures"
   ],
   "category": "Cafe",
   "menuItemsListed": 4,
   "hasVegFood": true,
   "source": "newdelhiairport.in (outlet page)"
  },
  {
   "id": "O22",
   "name": "Mumbai Central",
   "terminals": [
    "T3"
   ],
   "locations": [
    "T3 International Arrivals"
   ],
   "departureAreas": [],
   "category": "Quick service",
   "menuItemsListed": 5,
   "hasVegFood": true,
   "source": "newdelhiairport.in (outlet page)"
  },
  {
   "id": "O23",
   "name": "Falafel Express",
   "terminals": [
    "T3"
   ],
   "locations": [
    "T3 Domestic Departures"
   ],
   "departureAreas": [
    "T3 Domestic departures"
   ],
   "category": "Quick service",
   "menuItemsListed": 0,
   "hasVegFood": null,
   "source": "newdelhiairport.in (outlet page)"
  },
  {
   "id": "O24",
   "name": "Hello Goodbye Bar",
   "terminals": [
    "T2"
   ],
   "locations": [
    "T2 Departures",
    "T2 Domestic Departure"
   ],
   "departureAreas": [
    "T2 Departures"
   ],
   "category": "Bar",
   "menuItemsListed": 0,
   "hasVegFood": null,
   "source": "newdelhiairport.in (outlet page)"
  },
  {
   "id": "O25",
   "name": "Caffe Tonino",
   "terminals": [
    "T1",
    "T3"
   ],
   "locations": [
    "T1 Departure Food court",
    "T1 Domestic Departure, Gate No 5",
    "T1 Domestic Departure, Food Court",
    "T3 International Departures"
   ],
   "departureAreas": [
    "T1 Departures",
    "T3 International departures"
   ],
   "category": "Coffee shop",
   "menuItemsListed": 0,
   "hasVegFood": null,
   "source": "newdelhiairport.in (outlet page)"
  },
  {
   "id": "O26",
   "name": "Papparoti",
   "terminals": [
    "T1",
    "T3"
   ],
   "locations": [
    "T1 Domestic Departure, Food Court",
    "T3 Domestic Departures"
   ],
   "departureAreas": [
    "T1 Departures",
    "T3 Domestic departures"
   ],
   "category": "Bakery cafe",
   "menuItemsListed": 0,
   "hasVegFood": null,
   "source": "newdelhiairport.in (outlet page)"
  },
  {
   "id": "O27",
   "name": "Nourish",
   "terminals": [
    "T3"
   ],
   "locations": [
    "T3 Domestic Departures"
   ],
   "departureAreas": [
    "T3 Domestic departures"
   ],
   "category": "Cafe",
   "menuItemsListed": 2,
   "hasVegFood": false,
   "source": "newdelhiairport.in (outlet page)"
  },
  {
   "id": "O28",
   "name": "Ultra Bar",
   "terminals": [
    "T3"
   ],
   "locations": [
    "T3 Domestic Departures"
   ],
   "departureAreas": [
    "T3 Domestic departures"
   ],
   "category": "Bar",
   "menuItemsListed": 4,
   "hasVegFood": true,
   "source": "newdelhiairport.in (outlet page)"
  },
  {
   "id": "O29",
   "name": "Noodle Wok",
   "terminals": [
    "T3"
   ],
   "locations": [
    "T3 Arrivals",
    "T3 Domestic Arrivals"
   ],
   "departureAreas": [],
   "category": "Quick service",
   "menuItemsListed": 4,
   "hasVegFood": true,
   "source": "newdelhiairport.in (outlet page)"
  },
  {
   "id": "O30",
   "name": "Wrapafella",
   "terminals": [
    "T3"
   ],
   "locations": [
    "T3 International Departures"
   ],
   "departureAreas": [
    "T3 International departures"
   ],
   "category": "Quick service",
   "menuItemsListed": 0,
   "hasVegFood": null,
   "source": "newdelhiairport.in (outlet page)"
  },
  {
   "id": "O31",
   "name": "Nescafe",
   "terminals": [
    "T1",
    "T3"
   ],
   "locations": [
    "T1 Arrivals",
    "T3 Arrivals",
    "T3 Departures",
    "T3 Domestic Arrivals",
    "T3 Domestic Departures"
   ],
   "departureAreas": [
    "T3 Departures (dom/intl not stated)",
    "T3 Domestic departures"
   ],
   "category": "Coffee kiosk",
   "menuItemsListed": 0,
   "hasVegFood": null,
   "source": "newdelhiairport.in (outlet page)"
  },
  {
   "id": "O32",
   "name": "Hatti Kappi",
   "terminals": [
    "T2"
   ],
   "locations": [
    "T2 Departures"
   ],
   "departureAreas": [
    "T2 Departures"
   ],
   "category": "Coffee shop",
   "menuItemsListed": 0,
   "hasVegFood": null,
   "source": "newdelhiairport.in (outlet page)"
  },
  {
   "id": "O33",
   "name": "Network Bar",
   "terminals": [
    "T2"
   ],
   "locations": [
    "T2 Departures"
   ],
   "departureAreas": [
    "T2 Departures"
   ],
   "category": "Bar",
   "menuItemsListed": 0,
   "hasVegFood": null,
   "source": "newdelhiairport.in (outlet page)"
  },
  {
   "id": "O34",
   "name": "Burger King",
   "terminals": [
    "T3"
   ],
   "locations": [
    "T3 Domestic Departures"
   ],
   "departureAreas": [
    "T3 Domestic departures"
   ],
   "category": "Quick service",
   "menuItemsListed": 6,
   "hasVegFood": true,
   "source": "newdelhiairport.in (outlet page)"
  },
  {
   "id": "O35",
   "name": "Heineken Bar",
   "terminals": [
    "T3"
   ],
   "locations": [
    "T3 Domestic Departures"
   ],
   "departureAreas": [
    "T3 Domestic departures"
   ],
   "category": "Bar",
   "menuItemsListed": 0,
   "hasVegFood": null,
   "source": "newdelhiairport.in (outlet page)"
  },
  {
   "id": "O36",
   "name": "Chai Point",
   "terminals": [
    "T3"
   ],
   "locations": [
    "T3 International Departures"
   ],
   "departureAreas": [
    "T3 International departures"
   ],
   "category": "Cafe",
   "menuItemsListed": 6,
   "hasVegFood": true,
   "source": "newdelhiairport.in (outlet page)"
  },
  {
   "id": "O37",
   "name": "Carnatic Café",
   "terminals": [
    "T1",
    "T3"
   ],
   "locations": [
    "T1 Departure Food court",
    "T1 Domestic Departure, Level 5 Food Court",
    "T3 Domestic Departures"
   ],
   "departureAreas": [
    "T1 Departures",
    "T3 Domestic departures"
   ],
   "category": "South Indian",
   "menuItemsListed": 0,
   "hasVegFood": null,
   "source": "newdelhiairport.in (outlet page)"
  },
  {
   "id": "O38",
   "name": "Airr Toast",
   "terminals": [
    "T3"
   ],
   "locations": [
    "T3 International Departures",
    "T3 Domestic Departures"
   ],
   "departureAreas": [
    "T3 Domestic departures",
    "T3 International departures"
   ],
   "category": "Cafe",
   "menuItemsListed": 5,
   "hasVegFood": true,
   "source": "newdelhiairport.in (outlet page)"
  },
  {
   "id": "O39",
   "name": "Dhaba",
   "terminals": [
    "T3"
   ],
   "locations": [
    "T3 Domestic Departures"
   ],
   "departureAreas": [
    "T3 Domestic departures"
   ],
   "category": "Casual dining",
   "menuItemsListed": 4,
   "hasVegFood": true,
   "source": "newdelhiairport.in (outlet page)"
  },
  {
   "id": "O40",
   "name": "Franks",
   "terminals": [
    "T3"
   ],
   "locations": [
    "T3 Domestic Departures"
   ],
   "departureAreas": [
    "T3 Domestic departures"
   ],
   "category": "Quick service",
   "menuItemsListed": 0,
   "hasVegFood": null,
   "source": "newdelhiairport.in (outlet page)"
  },
  {
   "id": "O41",
   "name": "Biryani Blues",
   "terminals": [
    "T3"
   ],
   "locations": [
    "T3 Domestic Departures"
   ],
   "departureAreas": [
    "T3 Domestic departures"
   ],
   "category": "Quick service",
   "menuItemsListed": 0,
   "hasVegFood": null,
   "source": "newdelhiairport.in (outlet page)"
  },
  {
   "id": "O42",
   "name": "Moti Mahal Deluxe",
   "terminals": [
    "T3"
   ],
   "locations": [
    "T3 International Arrivals"
   ],
   "departureAreas": [],
   "category": "Casual dining",
   "menuItemsListed": 6,
   "hasVegFood": true,
   "source": "newdelhiairport.in (outlet page)"
  },
  {
   "id": "O43",
   "name": "Theobroma",
   "terminals": [
    "T3"
   ],
   "locations": [
    "T3 Domestic Arrival ACB",
    "T3 International Arrival M&G"
   ],
   "departureAreas": [],
   "category": "Bakery",
   "menuItemsListed": 3,
   "hasVegFood": true,
   "source": "newdelhiairport.in (outlet page)"
  },
  {
   "id": "O44",
   "name": "Idli.com",
   "terminals": [
    "T3"
   ],
   "locations": [
    "T3"
   ],
   "departureAreas": [
    "T3 Not stated"
   ],
   "category": "South Indian",
   "menuItemsListed": 0,
   "hasVegFood": null,
   "source": "third-party guide (allairportrestaurants.com / bestairportguide.com); official page did not load"
  },
  {
   "id": "O45",
   "name": "BUNO & KAFFA",
   "terminals": [
    "T3"
   ],
   "locations": [
    "T3"
   ],
   "departureAreas": [
    "T3 Not stated"
   ],
   "category": "Cafe",
   "menuItemsListed": 0,
   "hasVegFood": null,
   "source": "newdelhiairport.in blog (T3); official outlet page did not load"
  },
  {
   "id": "O46",
   "name": "Cafe Espresso",
   "terminals": [
    "T2",
    "T3"
   ],
   "locations": [
    "T2 Departures",
    "T3 Domestic Departures"
   ],
   "departureAreas": [
    "T2 Departures",
    "T3 Domestic departures"
   ],
   "category": "Coffee shop",
   "menuItemsListed": 0,
   "hasVegFood": null,
   "source": "third-party guide (allairportrestaurants.com / bestairportguide.com); official page did not load"
  },
  {
   "id": "O47",
   "name": "Grab & Fly",
   "terminals": [
    "T1",
    "T2"
   ],
   "locations": [
    "T1 Departures",
    "T2 Departures"
   ],
   "departureAreas": [
    "T1 Departures",
    "T2 Departures"
   ],
   "category": "Grab & go",
   "menuItemsListed": 0,
   "hasVegFood": null,
   "source": "third-party guide (allairportrestaurants.com / bestairportguide.com); official page did not load"
  },
  {
   "id": "O48",
   "name": "Gujrati Svado",
   "terminals": [
    "T2"
   ],
   "locations": [
    "T2 Departures"
   ],
   "departureAreas": [
    "T2 Departures"
   ],
   "category": "Quick service",
   "menuItemsListed": 0,
   "hasVegFood": null,
   "source": "third-party guide (allairportrestaurants.com / bestairportguide.com); official page did not load"
  },
  {
   "id": "O49",
   "name": "Krispy Kreme Kiosk",
   "terminals": [
    "T3"
   ],
   "locations": [
    "T3"
   ],
   "departureAreas": [
    "T3 Not stated"
   ],
   "category": "Dessert",
   "menuItemsListed": 0,
   "hasVegFood": null,
   "source": "third-party guide (allairportrestaurants.com / bestairportguide.com); official page did not load"
  },
  {
   "id": "O50",
   "name": "Noodle",
   "terminals": [
    "T1",
    "T2"
   ],
   "locations": [
    "T1 Departures",
    "T2 Departures"
   ],
   "departureAreas": [
    "T1 Departures",
    "T2 Departures"
   ],
   "category": "Quick service",
   "menuItemsListed": 0,
   "hasVegFood": null,
   "source": "third-party guide (allairportrestaurants.com / bestairportguide.com); official page did not load"
  },
  {
   "id": "O51",
   "name": "Taste of India",
   "terminals": [
    "T1",
    "T2"
   ],
   "locations": [
    "T1 Departures",
    "T2 Departures"
   ],
   "departureAreas": [
    "T1 Departures",
    "T2 Departures"
   ],
   "category": "Food court",
   "menuItemsListed": 0,
   "hasVegFood": null,
   "source": "third-party guide (allairportrestaurants.com / bestairportguide.com); official page did not load"
  },
  {
   "id": "O52",
   "name": "Dosa factory & Noodle",
   "terminals": [
    "T1",
    "T2"
   ],
   "locations": [
    "T1 Departures",
    "T2 Departures"
   ],
   "departureAreas": [
    "T1 Departures",
    "T2 Departures"
   ],
   "category": "Quick service",
   "menuItemsListed": 0,
   "hasVegFood": null,
   "source": "third-party guide (allairportrestaurants.com / bestairportguide.com); official page did not load"
  },
  {
   "id": "O53",
   "name": "Fresh & Healthy",
   "terminals": [
    "T2"
   ],
   "locations": [
    "T2 Departures"
   ],
   "departureAreas": [
    "T2 Departures"
   ],
   "category": "Quick service",
   "menuItemsListed": 0,
   "hasVegFood": null,
   "source": "third-party guide (allairportrestaurants.com / bestairportguide.com); official page did not load"
  },
  {
   "id": "O54",
   "name": "Tim Hortons",
   "terminals": [
    "T3"
   ],
   "locations": [
    "T3"
   ],
   "departureAreas": [
    "T3 Not stated"
   ],
   "category": "Coffee shop",
   "menuItemsListed": 0,
   "hasVegFood": null,
   "source": "third-party guide (allairportrestaurants.com / bestairportguide.com); official page did not load"
  },
  {
   "id": "O55",
   "name": "Delhi Capitals",
   "terminals": [],
   "locations": [],
   "departureAreas": [],
   "category": "Not stated",
   "menuItemsListed": 0,
   "hasVegFood": null,
   "source": "listed in official directory; location not found"
  },
  {
   "id": "O56",
   "name": "Grab & Go",
   "terminals": [],
   "locations": [],
   "departureAreas": [],
   "category": "Not stated",
   "menuItemsListed": 0,
   "hasVegFood": null,
   "source": "listed in official directory; location not found"
  },
  {
   "id": "O57",
   "name": "Round D Clock",
   "terminals": [],
   "locations": [],
   "departureAreas": [],
   "category": "Not stated",
   "menuItemsListed": 0,
   "hasVegFood": null,
   "source": "listed in official directory; location not found"
  }
 ],
 "menu": [
  {
   "outletId": "O02",
   "outlet": "Costa Coffee",
   "item": "Bun Omelette",
   "priceInr": 190,
   "veg": false,
   "drink": false
  },
  {
   "outletId": "O02",
   "outlet": "Costa Coffee",
   "item": "Chilli Chicken Puff",
   "priceInr": 180,
   "veg": false,
   "drink": false
  },
  {
   "outletId": "O02",
   "outlet": "Costa Coffee",
   "item": "Tomato Mozzarella Focaccia Sandwich",
   "priceInr": 295,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O02",
   "outlet": "Costa Coffee",
   "item": "Roasted Vegetable Sandwich",
   "priceInr": 300,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O02",
   "outlet": "Costa Coffee",
   "item": "Masala Paneer Sandwich",
   "priceInr": 350,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O02",
   "outlet": "Costa Coffee",
   "item": "Cappuccino",
   "priceInr": 325,
   "veg": true,
   "drink": true
  },
  {
   "outletId": "O02",
   "outlet": "Costa Coffee",
   "item": "Americano",
   "priceInr": 270,
   "veg": true,
   "drink": true
  },
  {
   "outletId": "O03",
   "outlet": "Curry Kitchen",
   "item": "Puri Subzi",
   "priceInr": 197,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O03",
   "outlet": "Curry Kitchen",
   "item": "Kachori Subzi",
   "priceInr": 164,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O03",
   "outlet": "Curry Kitchen",
   "item": "Egg Kadai Chawal / 2 Paratha",
   "priceInr": 230,
   "veg": false,
   "drink": false
  },
  {
   "outletId": "O03",
   "outlet": "Curry Kitchen",
   "item": "Kadhai Chicken Chawal / 2 Paratha",
   "priceInr": 296,
   "veg": false,
   "drink": false
  },
  {
   "outletId": "O03",
   "outlet": "Curry Kitchen",
   "item": "Butter Chicken Chawal / 2 Paratha",
   "priceInr": 296,
   "veg": false,
   "drink": false
  },
  {
   "outletId": "O03",
   "outlet": "Curry Kitchen",
   "item": "Deluxe Non Veg Thali",
   "priceInr": 492,
   "veg": false,
   "drink": false
  },
  {
   "outletId": "O03",
   "outlet": "Curry Kitchen",
   "item": "Masala Nimbu Pani",
   "priceInr": 100,
   "veg": true,
   "drink": true
  },
  {
   "outletId": "O04",
   "outlet": "Dilli Streat",
   "item": "Paneer Bread Pakoda (1 pc)",
   "priceInr": 329,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O04",
   "outlet": "Dilli Streat",
   "item": "Spicy Paneer Burrito",
   "priceInr": 375,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O04",
   "outlet": "Dilli Streat",
   "item": "Lebanese Chicken Burrito",
   "priceInr": 390,
   "veg": false,
   "drink": false
  },
  {
   "outletId": "O04",
   "outlet": "Dilli Streat",
   "item": "Falafel Burrito",
   "priceInr": 375,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O04",
   "outlet": "Dilli Streat",
   "item": "Filter Coffee",
   "priceInr": 329,
   "veg": true,
   "drink": true
  },
  {
   "outletId": "O04",
   "outlet": "Dilli Streat",
   "item": "Cappuccino",
   "priceInr": 343,
   "veg": true,
   "drink": true
  },
  {
   "outletId": "O05",
   "outlet": "Dominos",
   "item": "5 Cheese Gourmet Pizza",
   "priceInr": 707,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O05",
   "outlet": "Dominos",
   "item": "Primavera Gourmet Pizza",
   "priceInr": 707,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O05",
   "outlet": "Dominos",
   "item": "Chicken Pepperoni Gourmet Pizza",
   "priceInr": 899,
   "veg": false,
   "drink": false
  },
  {
   "outletId": "O05",
   "outlet": "Dominos",
   "item": "Smoked Chicken Gourmet Pizza",
   "priceInr": 899,
   "veg": false,
   "drink": false
  },
  {
   "outletId": "O05",
   "outlet": "Dominos",
   "item": "Burrata Pesto Gourmet Pizza",
   "priceInr": 1259,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O06",
   "outlet": "KFC",
   "item": "Popcorn Chicken",
   "priceInr": 195,
   "veg": false,
   "drink": false
  },
  {
   "outletId": "O06",
   "outlet": "KFC",
   "item": "Fries",
   "priceInr": 110,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O06",
   "outlet": "KFC",
   "item": "Classic Chicken Rice Bowl",
   "priceInr": 448,
   "veg": false,
   "drink": true
  },
  {
   "outletId": "O06",
   "outlet": "KFC",
   "item": "7Up",
   "priceInr": 129,
   "veg": true,
   "drink": true
  },
  {
   "outletId": "O07",
   "outlet": "Masala Twist",
   "item": "Veg Puff",
   "priceInr": 153,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O07",
   "outlet": "Masala Twist",
   "item": "Grilled Veg Sandwich + Tea/Coffee",
   "priceInr": 323,
   "veg": true,
   "drink": true
  },
  {
   "outletId": "O07",
   "outlet": "Masala Twist",
   "item": "Veg Burger + Tea/Coffee",
   "priceInr": 306,
   "veg": true,
   "drink": true
  },
  {
   "outletId": "O07",
   "outlet": "Masala Twist",
   "item": "Paneer Kathi Roll Combo",
   "priceInr": 383,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O07",
   "outlet": "Masala Twist",
   "item": "Chicken Burger",
   "priceInr": 241,
   "veg": false,
   "drink": false
  },
  {
   "outletId": "O07",
   "outlet": "Masala Twist",
   "item": "Chicken Kathi Roll Combo",
   "priceInr": 405,
   "veg": false,
   "drink": false
  },
  {
   "outletId": "O07",
   "outlet": "Masala Twist",
   "item": "Chicken Tikka Sandwich Combo",
   "priceInr": 472,
   "veg": false,
   "drink": false
  },
  {
   "outletId": "O09",
   "outlet": "Pizza Hut Express",
   "item": "Mazedar Makhni Paneer Pizza",
   "priceInr": 483,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O09",
   "outlet": "Pizza Hut Express",
   "item": "Murgh Malai Chicken Pizza",
   "priceInr": 483,
   "veg": false,
   "drink": false
  },
  {
   "outletId": "O09",
   "outlet": "Pizza Hut Express",
   "item": "Chicken Pepperoni Pizza",
   "priceInr": 417,
   "veg": false,
   "drink": false
  },
  {
   "outletId": "O09",
   "outlet": "Pizza Hut Express",
   "item": "Dhabe Da Keema Pizza",
   "priceInr": 417,
   "veg": false,
   "drink": false
  },
  {
   "outletId": "O09",
   "outlet": "Pizza Hut Express",
   "item": "Pepsi",
   "priceInr": 109,
   "veg": true,
   "drink": true
  },
  {
   "outletId": "O11",
   "outlet": "Subway",
   "item": "Chilli Bean Patty Wrap",
   "priceInr": 440,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O11",
   "outlet": "Subway",
   "item": "Double Egg n Cheese Omelette Wrap",
   "priceInr": 465,
   "veg": false,
   "drink": false
  },
  {
   "outletId": "O11",
   "outlet": "Subway",
   "item": "Spicy Chicken Keema Wrap",
   "priceInr": 465,
   "veg": false,
   "drink": false
  },
  {
   "outletId": "O11",
   "outlet": "Subway",
   "item": "Lamb Pepperoni Wrap",
   "priceInr": 465,
   "veg": false,
   "drink": false
  },
  {
   "outletId": "O12",
   "outlet": "Vaango",
   "item": "Idli",
   "priceInr": 70,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O12",
   "outlet": "Vaango",
   "item": "Vada",
   "priceInr": 94,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O12",
   "outlet": "Vaango",
   "item": "Rice Idli (3 pc)",
   "priceInr": 153,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O12",
   "outlet": "Vaango",
   "item": "Onion Rawa Masala Dosa",
   "priceInr": 208,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O12",
   "outlet": "Vaango",
   "item": "Ghee Roast Dosa",
   "priceInr": 230,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O12",
   "outlet": "Vaango",
   "item": "Masala Chai",
   "priceInr": 87,
   "veg": true,
   "drink": true
  },
  {
   "outletId": "O14",
   "outlet": "Cafeccino",
   "item": "Rajma Chawal",
   "priceInr": 203,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O14",
   "outlet": "Cafeccino",
   "item": "Chole Chawal",
   "priceInr": 203,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O14",
   "outlet": "Cafeccino",
   "item": "Mumbai Pav Bhaji",
   "priceInr": 208,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O14",
   "outlet": "Cafeccino",
   "item": "Medu Vada",
   "priceInr": 230,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O14",
   "outlet": "Cafeccino",
   "item": "Chicken Khurchan Roll",
   "priceInr": 268,
   "veg": false,
   "drink": false
  },
  {
   "outletId": "O14",
   "outlet": "Cafeccino",
   "item": "Cappuccino",
   "priceInr": 219,
   "veg": true,
   "drink": true
  },
  {
   "outletId": "O16",
   "outlet": "The Irish House",
   "item": "Jalapeno and Corn Cheese Fingers",
   "priceInr": 350,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O16",
   "outlet": "The Irish House",
   "item": "Old Fashioned Onion Rings",
   "priceInr": 325,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O16",
   "outlet": "The Irish House",
   "item": "The Irish Burger",
   "priceInr": 415,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O16",
   "outlet": "The Irish House",
   "item": "Chicken Grande Nachos",
   "priceInr": 535,
   "veg": false,
   "drink": false
  },
  {
   "outletId": "O18",
   "outlet": "Flying Bites",
   "item": "Wrap Spicy Paneer",
   "priceInr": 372,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O18",
   "outlet": "Flying Bites",
   "item": "Veg Turnovers",
   "priceInr": 250,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O18",
   "outlet": "Flying Bites",
   "item": "Spinach and Corn Sandwich",
   "priceInr": 414,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O18",
   "outlet": "Flying Bites",
   "item": "Rajma Chawal",
   "priceInr": 407,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O18",
   "outlet": "Flying Bites",
   "item": "Wrap Mexican Burrito (chicken)",
   "priceInr": 335,
   "veg": false,
   "drink": false
  },
  {
   "outletId": "O18",
   "outlet": "Flying Bites",
   "item": "Lassi",
   "priceInr": 270,
   "veg": true,
   "drink": true
  },
  {
   "outletId": "O21",
   "outlet": "Chaayos",
   "item": "Samosa (2 pcs)",
   "priceInr": 171,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O21",
   "outlet": "Chaayos",
   "item": "Bread Pakora (2 pcs)",
   "priceInr": 171,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O21",
   "outlet": "Chaayos",
   "item": "Cucumber, Tomato and Cheese Sandwich",
   "priceInr": 247,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O21",
   "outlet": "Chaayos",
   "item": "Adrak Elaichi Chai",
   "priceInr": 132,
   "veg": true,
   "drink": true
  },
  {
   "outletId": "O22",
   "outlet": "Mumbai Central",
   "item": "Dabeli",
   "priceInr": 217,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O22",
   "outlet": "Mumbai Central",
   "item": "Bombay Masala Veg Pulao",
   "priceInr": 398,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O22",
   "outlet": "Mumbai Central",
   "item": "Veg Thali",
   "priceInr": 447,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O22",
   "outlet": "Mumbai Central",
   "item": "Paneer Makhani",
   "priceInr": 471,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O22",
   "outlet": "Mumbai Central",
   "item": "Mango Lassi",
   "priceInr": 164,
   "veg": true,
   "drink": true
  },
  {
   "outletId": "O27",
   "outlet": "Nourish",
   "item": "Herbal Tea Lemon",
   "priceInr": 140,
   "veg": true,
   "drink": true
  },
  {
   "outletId": "O27",
   "outlet": "Nourish",
   "item": "Mocktail Sunset",
   "priceInr": 325,
   "veg": true,
   "drink": true
  },
  {
   "outletId": "O28",
   "outlet": "Ultra Bar",
   "item": "Veg Fingers",
   "priceInr": 257,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O28",
   "outlet": "Ultra Bar",
   "item": "Peanut Masala",
   "priceInr": 240,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O28",
   "outlet": "Ultra Bar",
   "item": "Chicken Nuggets",
   "priceInr": 300,
   "veg": false,
   "drink": false
  },
  {
   "outletId": "O28",
   "outlet": "Ultra Bar",
   "item": "Chicken Lollypops",
   "priceInr": 540,
   "veg": false,
   "drink": false
  },
  {
   "outletId": "O29",
   "outlet": "Noodle Wok",
   "item": "Veg Rice Chow Box",
   "priceInr": 225,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O29",
   "outlet": "Noodle Wok",
   "item": "Vegetable Noodle Chow Box",
   "priceInr": 225,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O29",
   "outlet": "Noodle Wok",
   "item": "Rice Chow Box Chicken",
   "priceInr": 250,
   "veg": false,
   "drink": false
  },
  {
   "outletId": "O29",
   "outlet": "Noodle Wok",
   "item": "Chilli Chicken Dry",
   "priceInr": 375,
   "veg": false,
   "drink": false
  },
  {
   "outletId": "O34",
   "outlet": "Burger King",
   "item": "Crispy Veg Burger",
   "priceInr": 125,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O34",
   "outlet": "Burger King",
   "item": "Fries",
   "priceInr": 139,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O34",
   "outlet": "Burger King",
   "item": "Crispy Chicken Burger",
   "priceInr": 189,
   "veg": false,
   "drink": false
  },
  {
   "outletId": "O34",
   "outlet": "Burger King",
   "item": "Lite Whopper Jr. Chicken",
   "priceInr": 219,
   "veg": false,
   "drink": false
  },
  {
   "outletId": "O34",
   "outlet": "Burger King",
   "item": "Boneless Chicken Wings",
   "priceInr": 249,
   "veg": false,
   "drink": false
  },
  {
   "outletId": "O34",
   "outlet": "Burger King",
   "item": "Classic Whopper Mutton",
   "priceInr": 399,
   "veg": false,
   "drink": true
  },
  {
   "outletId": "O36",
   "outlet": "Chai Point",
   "item": "Tutti Fruity Bun Maska",
   "priceInr": 119,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O36",
   "outlet": "Chai Point",
   "item": "Chai Masala Cake",
   "priceInr": 169,
   "veg": true,
   "drink": true
  },
  {
   "outletId": "O36",
   "outlet": "Chai Point",
   "item": "Loaded Aloo Paratha",
   "priceInr": 219,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O36",
   "outlet": "Chai Point",
   "item": "Freshly Made Bun Omelette",
   "priceInr": 159,
   "veg": false,
   "drink": false
  },
  {
   "outletId": "O36",
   "outlet": "Chai Point",
   "item": "Double Egg Roll",
   "priceInr": 229,
   "veg": false,
   "drink": false
  },
  {
   "outletId": "O36",
   "outlet": "Chai Point",
   "item": "Darbari Chicken and Paratha",
   "priceInr": 339,
   "veg": false,
   "drink": false
  },
  {
   "outletId": "O38",
   "outlet": "Airr Toast",
   "item": "Peanut Butter and Honey Toast",
   "priceInr": 305,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O38",
   "outlet": "Airr Toast",
   "item": "Jungle Marinara Toast",
   "priceInr": 305,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O38",
   "outlet": "Airr Toast",
   "item": "Pesto Tomato Mozzarella Toast",
   "priceInr": 343,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O38",
   "outlet": "Airr Toast",
   "item": "Mushroom and Jalapeno Toast",
   "priceInr": 352,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O38",
   "outlet": "Airr Toast",
   "item": "Assam Tea with Milk",
   "priceInr": 152,
   "veg": true,
   "drink": true
  },
  {
   "outletId": "O39",
   "outlet": "Dhaba",
   "item": "Dilli Special Faluda",
   "priceInr": 175,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O39",
   "outlet": "Dhaba",
   "item": "Amritsari Kulcha Bhoj Thali",
   "priceInr": 872,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O39",
   "outlet": "Dhaba",
   "item": "Puran Chicken Curry",
   "priceInr": 611,
   "veg": false,
   "drink": false
  },
  {
   "outletId": "O39",
   "outlet": "Dhaba",
   "item": "Jamindara Non Veg Thali",
   "priceInr": 1303,
   "veg": false,
   "drink": false
  },
  {
   "outletId": "O42",
   "outlet": "Moti Mahal Deluxe",
   "item": "Aloo Paratha Combo",
   "priceInr": 281,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O42",
   "outlet": "Moti Mahal Deluxe",
   "item": "Pav Bhaji Combo",
   "priceInr": 293,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O42",
   "outlet": "Moti Mahal Deluxe",
   "item": "Chole Kulcha Combo",
   "priceInr": 311,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O42",
   "outlet": "Moti Mahal Deluxe",
   "item": "Paneer Paratha Combo",
   "priceInr": 323,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O42",
   "outlet": "Moti Mahal Deluxe",
   "item": "Veg Biryani Combo",
   "priceInr": 400,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O42",
   "outlet": "Moti Mahal Deluxe",
   "item": "Kullad Chai",
   "priceInr": 96,
   "veg": true,
   "drink": true
  },
  {
   "outletId": "O43",
   "outlet": "Theobroma",
   "item": "Walnut Brownie (1 pc)",
   "priceInr": 110,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O43",
   "outlet": "Theobroma",
   "item": "Vanilla and Blueberry Cupcake",
   "priceInr": 120,
   "veg": true,
   "drink": false
  },
  {
   "outletId": "O43",
   "outlet": "Theobroma",
   "item": "Eggless Dutch Truffle Cake",
   "priceInr": 625,
   "veg": false,
   "drink": false
  }
 ],
 "lounges": [
  {
   "id": "L01",
   "name": "Encalm Lounge",
   "terminal": "T1",
   "area": "Departures",
   "location": "After security, via Levels 4 and 5 (mezzanine, near food court)",
   "hours": "24 hours",
   "walkInInr": 2550,
   "access": "Walk-in, Priority Pass, eligible cards",
   "source": "Delhi Airport / Priority Pass via travelshifu.com (checked 17 Oct 2026)"
  },
  {
   "id": "L02",
   "name": "Encalm Privé",
   "terminal": "T1",
   "area": "Departures",
   "location": "Mezzanine Level 5 (exact spot not published)",
   "hours": "Not published",
   "walkInInr": 4000,
   "access": "Walk-in",
   "source": "Delhi Airport via travelshifu.com"
  },
  {
   "id": "L03",
   "name": "American Express Centurion Lounge",
   "terminal": "T1",
   "area": "Departures",
   "location": "Airside, Level 4, near Gate 2",
   "hours": "24 hours",
   "walkInInr": null,
   "access": "Amex Platinum / Centurion card members only",
   "source": "loungedeal.com"
  },
  {
   "id": "L04",
   "name": "Encalm Lounge",
   "terminal": "T2",
   "area": "Departures",
   "location": "After security, food court level",
   "hours": "24 hours",
   "walkInInr": 2550,
   "access": "Walk-in, Priority Pass, eligible cards",
   "source": "Delhi Airport / Priority Pass via travelshifu.com"
  },
  {
   "id": "L05",
   "name": "Encalm Lounge (Domestic)",
   "terminal": "T3",
   "area": "Domestic departures",
   "location": "Security hold area, food court level",
   "hours": "24 hours",
   "walkInInr": 2550,
   "access": "Walk-in, Priority Pass, eligible cards",
   "source": "Priority Pass / Amex / travelshifu.com"
  },
  {
   "id": "L06",
   "name": "Air India Lounge (Domestic)",
   "terminal": "T3",
   "area": "Domestic departures",
   "location": "Level 2, next to food court, after security",
   "hours": "24 hours",
   "walkInInr": null,
   "access": "Eligible Air India / Star Alliance passengers (not sold)",
   "source": "Star Alliance via travelshifu.com"
  },
  {
   "id": "L07",
   "name": "Encalm Lounge (International)",
   "terminal": "T3",
   "area": "International departures",
   "location": "Security hold area, food court level, next to Encalm Spa",
   "hours": "24 hours",
   "walkInInr": 4150,
   "access": "Walk-in, Priority Pass, eligible cards",
   "source": "Delhi Airport / Priority Pass / Amex"
  },
  {
   "id": "L08",
   "name": "Encalm Privé (International)",
   "terminal": "T3",
   "area": "International departures",
   "location": "Level 3: turn right from retail area, take the lift",
   "hours": "24 hours",
   "walkInInr": 5150,
   "access": "Premium passengers of contracted airlines, walk-in",
   "source": "Delhi Airport / Star Alliance via travelshifu.com"
  },
  {
   "id": "L09",
   "name": "Encalm Xenia (first class)",
   "terminal": "T3",
   "area": "International departures",
   "location": "International departures (exact spot not published)",
   "hours": "Not published",
   "walkInInr": 12000,
   "access": "Paid entry",
   "source": "Delhi Airport via travelshifu.com"
  },
  {
   "id": "L10",
   "name": "Air India Maharaja Lounge",
   "terminal": "T3",
   "area": "International departures",
   "location": "International pier, airside",
   "hours": "Not published",
   "walkInInr": null,
   "access": "Air India First/Business, Maharaja Club Platinum/Gold (not sold)",
   "source": "Air India release via travelshifu.com"
  },
  {
   "id": "L11",
   "name": "Encalm Lounge (Arrivals)",
   "terminal": "T3",
   "area": "Arrivals (landside)",
   "location": "Meeters and greeters area near Gate 4",
   "hours": "24 hours",
   "walkInInr": null,
   "access": "Priority Pass with same-day boarding pass",
   "source": "Delhi Airport / Priority Pass via travelshifu.com"
  },
  {
   "id": "L12",
   "name": "Encalm Transit Lounges",
   "terminal": "T3",
   "area": "Arrivals (transit)",
   "location": "Domestic: opposite exit gate 1; International: opposite exit gate 6",
   "hours": "Not published",
   "walkInInr": null,
   "access": "Transit passengers; nap and shower rooms",
   "source": "Delhi Airport via travelshifu.com"
  }
 ]
};
