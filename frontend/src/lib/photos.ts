const U = "https://images.unsplash.com/photo-";
/** Stock photos (Unsplash licence) used by the site itself. Listings bring their own. */
export const PHOTO = {
  sunsetBeach: `${U}1507525428034-b723cf961d3e`,
  santorini: `${U}1570077188670-e3a8d69ac5ff`,
  paris: `${U}1502602898657-3e91760cbb34`,
  kyoto: `${U}1493976040374-85c8e12f0c0e`,
  rome: `${U}1552832230-c0197dd311b5`,
  bali: `${U}1537996194471-e657df975ab4`,
  mysorePalace: `${U}1590766940554-634a7ed41450`,
  pool: `${U}1566073771259-6a8506099945`,
  roadTrip: `${U}1558981806-ec527fa84c39`,
  hiker: `${U}1503220317375-aaad61436b1b`,
};

/** Cities shown as starting points for Explore nearby. */
export const CITIES = [
  { name: "Paris", country: "France", lat: 48.858, lng: 2.295, photo: `${U}1502602898657-3e91760cbb34` },
  { name: "Kyoto", country: "Japan", lat: 35.004, lng: 135.775, photo: `${U}1493976040374-85c8e12f0c0e` },
  { name: "Dubai", country: "United Arab Emirates", lat: 25.197, lng: 55.274, photo: `${U}1512453979798-5ea266f8880c` },
  { name: "Cape Town", country: "South Africa", lat: -33.904, lng: 18.421, photo: `${U}1580060839134-75a5edca2e99` },
  { name: "Rio de Janeiro", country: "Brazil", lat: -22.971, lng: -43.182, photo: `${U}1483729558449-99ef09a8c325` },
  { name: "Singapore", country: "Singapore", lat: 1.283, lng: 103.861, photo: `${U}1525625293386-3f8f99389edd` },
  { name: "Istanbul", country: "Türkiye", lat: 41.009, lng: 28.98, photo: `${U}1524231757912-21f4fe3a7200` },
  { name: "Rome", country: "Italy", lat: 41.89, lng: 12.492, photo: `${U}1552832230-c0197dd311b5` },
  { name: "Sydney", country: "Australia", lat: -33.857, lng: 151.215, photo: `${U}1506973035872-a4ec16b8e8d9` },
  { name: "New York City", country: "United States", lat: 40.758, lng: -73.986, photo: `${U}1496442226666-8d4d0e62e6e9` },
  { name: "Bangkok", country: "Thailand", lat: 13.75, lng: 100.491, photo: `${U}1508009603885-50cf7c579365` },
  { name: "London", country: "United Kingdom", lat: 51.508, lng: -0.128, photo: `${U}1513635269975-59663e0ac1ad` },
];
