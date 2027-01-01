import "server-only";

export type Category = { label: string; phrases: string[] };

const category = (label: string, phrases: string): Category => ({
  label,
  phrases: phrases.split(", "),
});

/** Maps everyday words to search categories. Plurals are handled by the interpreter. */
export const CATEGORIES: Category[] = [
  category(
    "Pharmacies",
    "pharmacy, chemist, drugstore, drug store, medicine, medical store, medical shop, prescription",
  ),
  category("Hospitals", "hospital, emergency room, emergency"),
  category("Doctors and clinics", "doctor, clinic, gp, physician, medical centre, medical center"),
  category("Dentists", "dentist, dental, dental clinic, toothache"),
  category("Vets", "vet, veterinary, veterinarian, animal hospital"),
  category("Cafes", "cafe, café, coffee, coffee shop, tea, tea shop"),
  category("Restaurants", "restaurant, dinner, lunch, dining"),
  category("Places to eat", "food, eat, hungry, meal"),
  category("Fast food", "fast food, takeaway, takeout, take away"),
  category("Bars and pubs", "bar, pub, beer, drinks"),
  category("Bakeries", "bakery, bread, pastry, cake, cake shop"),
  category(
    "Groceries",
    "grocery, grocery store, grocery shop, supermarket, convenience store, vegetables, milk",
  ),
  category("ATMs", "atm, cash, cash machine, withdraw money"),
  category("Banks", "bank"),
  category(
    "Fuel stations",
    "fuel, petrol, petrol station, petrol pump, gas station, fuel station, diesel",
  ),
  category("EV charging", "ev charging, ev charger, charging station, charge my car"),
  category("Parking", "parking, car park, parking lot"),
  category("Car repair", "mechanic, car repair, garage, fix my car, tyre, tire, car service"),
  category("Hotels and stays", "hotel, hostel, motel, guest house, place to stay, accommodation"),
  category("Gyms", "gym, fitness, fitness centre, fitness center, workout"),
  category("Parks", "park, playground"),
  category(
    "Hair and beauty",
    "hairdresser, haircut, barber, salon, hair salon, beauty salon, beauty parlour",
  ),
  category("Laundry", "laundry, laundromat, dry cleaner, dry cleaning"),
  category("Plumbers", "plumber, plumbing"),
  category("Electricians", "electrician"),
  category("Hardware stores", "hardware, hardware store, hardware shop, tools"),
  category(
    "Phone and electronics",
    "electronics, mobile shop, phone shop, phone repair, computer shop, electronics store",
  ),
  category("Clothing", "clothes, clothing, clothing store, fashion"),
  category("Bookshops", "bookshop, bookstore, book shop, book store, book"),
  category("Pet shops", "pet shop, pet store, pet food"),
  category("Florists", "florist, flower, flower shop"),
  category("Schools", "school"),
  category("Libraries", "library"),
  category("Post offices", "post office, post, parcel"),
  category("Police", "police, police station"),
  category("Toilets", "toilet, restroom, bathroom, washroom"),
  category("Cinemas", "cinema, movie, movie theater, movie theatre"),
];
