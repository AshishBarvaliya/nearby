import "server-only";

export type TagSelector = { key: string; values: string[] };
export type Category = { label: string; selectors: TagSelector[]; phrases: string[] };

const category = (label: string, tags: Record<string, string>, phrases: string): Category => ({
  label,
  selectors: Object.entries(tags).map(([key, values]) => ({ key, values: values.split("|") })),
  phrases: phrases.split(", "),
});

/** Maps everyday words to OpenStreetMap tags. Plurals are handled by the interpreter. */
export const CATEGORIES: Category[] = [
  category(
    "Pharmacies",
    { amenity: "pharmacy" },
    "pharmacy, chemist, drugstore, drug store, medicine, medical store, medical shop, prescription",
  ),
  category("Hospitals", { amenity: "hospital" }, "hospital, emergency room, emergency"),
  category(
    "Doctors and clinics",
    { amenity: "doctors|clinic" },
    "doctor, clinic, gp, physician, medical centre, medical center",
  ),
  category("Dentists", { amenity: "dentist" }, "dentist, dental, dental clinic, toothache"),
  category("Vets", { amenity: "veterinary" }, "vet, veterinary, veterinarian, animal hospital"),
  category(
    "Cafes",
    { amenity: "cafe", shop: "coffee" },
    "cafe, café, coffee, coffee shop, tea, tea shop",
  ),
  category("Restaurants", { amenity: "restaurant" }, "restaurant, dinner, lunch, dining"),
  category(
    "Places to eat",
    { amenity: "restaurant|fast_food|food_court" },
    "food, eat, hungry, meal",
  ),
  category("Fast food", { amenity: "fast_food" }, "fast food, takeaway, takeout, take away"),
  category("Bars and pubs", { amenity: "bar|pub" }, "bar, pub, beer, drinks"),
  category("Bakeries", { shop: "bakery|pastry" }, "bakery, bread, pastry, cake, cake shop"),
  category(
    "Groceries",
    { shop: "supermarket|convenience|grocery|greengrocer" },
    "grocery, grocery store, grocery shop, supermarket, convenience store, vegetables, milk",
  ),
  category("ATMs", { amenity: "atm" }, "atm, cash, cash machine, withdraw money"),
  category("Banks", { amenity: "bank" }, "bank"),
  category(
    "Fuel stations",
    { amenity: "fuel" },
    "fuel, petrol, petrol station, petrol pump, gas station, fuel station, diesel",
  ),
  category(
    "EV charging",
    { amenity: "charging_station" },
    "ev charging, ev charger, charging station, charge my car",
  ),
  category("Parking", { amenity: "parking" }, "parking, car park, parking lot"),
  category(
    "Car repair",
    { shop: "car_repair|tyres" },
    "mechanic, car repair, garage, fix my car, tyre, tire, car service",
  ),
  category(
    "Hotels and stays",
    { tourism: "hotel|guest_house|hostel|motel" },
    "hotel, hostel, motel, guest house, place to stay, accommodation",
  ),
  category(
    "Gyms",
    { leisure: "fitness_centre|sports_centre" },
    "gym, fitness, fitness centre, fitness center, workout",
  ),
  category("Parks", { leisure: "park|playground" }, "park, playground"),
  category(
    "Hair and beauty",
    { shop: "hairdresser|beauty" },
    "hairdresser, haircut, barber, salon, hair salon, beauty salon, beauty parlour",
  ),
  category(
    "Laundry",
    { shop: "laundry|dry_cleaning" },
    "laundry, laundromat, dry cleaner, dry cleaning",
  ),
  category("Plumbers", { craft: "plumber" }, "plumber, plumbing"),
  category("Electricians", { craft: "electrician" }, "electrician"),
  category(
    "Hardware stores",
    { shop: "hardware|doityourself" },
    "hardware, hardware store, hardware shop, tools",
  ),
  category(
    "Phone and electronics",
    { shop: "mobile_phone|electronics|computer" },
    "electronics, mobile shop, phone shop, phone repair, computer shop, electronics store",
  ),
  category("Clothing", { shop: "clothes|boutique" }, "clothes, clothing, clothing store, fashion"),
  category("Bookshops", { shop: "books" }, "bookshop, bookstore, book shop, book store, book"),
  category("Pet shops", { shop: "pet" }, "pet shop, pet store, pet food"),
  category("Florists", { shop: "florist" }, "florist, flower, flower shop"),
  category("Schools", { amenity: "school" }, "school"),
  category("Libraries", { amenity: "library" }, "library"),
  category("Post offices", { amenity: "post_office" }, "post office, post, parcel"),
  category("Police", { amenity: "police" }, "police, police station"),
  category("Toilets", { amenity: "toilets" }, "toilet, restroom, bathroom, washroom"),
  category("Cinemas", { amenity: "cinema" }, "cinema, movie, movie theater, movie theatre"),
];
