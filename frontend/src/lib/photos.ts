import type { PlaceCategory } from "./types";

const U = "https://images.unsplash.com/photo-";
/** Stock photos (Unsplash licence) used by the site itself. Listings bring their own. */
export const PHOTO = {
  sunsetBeach: `${U}1507525428034-b723cf961d3e`,
  houseboat: `${U}1602216056096-3b40cc0c9944`,
  tajDoor: `${U}1548013146-72479768bada`,
  gateway: `${U}1570168007204-dfb528c6958f`,
  temple: `${U}1582510003544-4d00b7f74220`,
  mysorePalace: `${U}1590766940554-634a7ed41450`,
  pool: `${U}1566073771259-6a8506099945`,
  roadTrip: `${U}1558981806-ec527fa84c39`,
  hiker: `${U}1503220317375-aaad61436b1b`,
};

/** A picture of the kind of place, for cards of places that have no photo of their own. */
export const PLACE_PHOTO: Partial<Record<PlaceCategory, string>> = {
  TEMPLE: PHOTO.temple,
  MALL: `${U}1519567241046-7f570eee3ce6`,
  FOOD: `${U}1668236543090-82eba5ee5976`,
  PARK: `${U}1585938389612-a552a28d6914`,
  MARKET: `${U}1533900298318-6b8da08a523e`,
  SIGHT: PHOTO.mysorePalace,
};
