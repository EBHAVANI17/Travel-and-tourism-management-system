-- DEMO DATA ONLY (enabled by the "demo" profile). Demo accounts use the password: Demo@1234

INSERT INTO users (full_name, username, email, phone, password_hash, role, company_name) VALUES
('Travvy Admin',      'admin',   'admin@travvy.example',  '9000000001', '$2a$12$2RPttVehjpAxwOcYYTtgtOwwYkKnVr96TbEvDvN0BNfX4CgBgpdTC', 'ADMIN',    NULL),
('Coastal Trails Co', 'coastal', 'agency@travvy.example', '9000000002', '$2a$12$2RPttVehjpAxwOcYYTtgtOwwYkKnVr96TbEvDvN0BNfX4CgBgpdTC', 'AGENCY',   'Coastal Trails Co'),
('Asha Traveller',    'asha',    'asha@travvy.example',   '9000000003', '$2a$12$2RPttVehjpAxwOcYYTtgtOwwYkKnVr96TbEvDvN0BNfX4CgBgpdTC', 'TRAVELER', NULL);

INSERT INTO tour_packages (agency_id, name, location, category, summary, description, itinerary, inclusions, exclusions, travel_tips, best_season, price, duration_days, max_group, available_from, available_to, image_url, featured) VALUES
(2, 'Goa Beach Escape', 'Goa', 'Beach',
 'Golden beaches, Portuguese lanes and sunset cruises on the Mandovi.',
 'Unwind on the beaches of North and South Goa, wander the colourful lanes of Fontainhas, explore Old Goa churches and end each day with seafood by the sea.',
 'Day 1: Arrive, check in, evening at Baga beach
Day 2: Old Goa churches and Fontainhas heritage walk
Day 3: Dolphin-spotting boat trip and Mandovi sunset cruise
Day 4: South Goa beaches - Palolem and Colva
Day 5: Spice plantation visit, departure',
 'Hotel stay (4 nights)
Daily breakfast
Airport transfers
Sightseeing by private cab
Sunset cruise tickets',
 'Flights or trains
Lunch and dinner
Water sports',
 'Carry sunscreen and light cotton clothes
Respect lifeguard flags - monsoon seas are rough
Rent scooters only with a valid licence and helmet',
 'November to February', 18999.00, 5, 20, DATE '2026-01-01', DATE '2027-12-31',
 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2', TRUE),

(2, 'Kerala Backwaters & Hills', 'Kerala', 'Nature',
 'Houseboat nights in Alleppey and misty tea gardens in Munnar.',
 'Drift through palm-fringed backwaters on a private houseboat, walk through the tea estates of Munnar and watch a Kathakali performance in Kochi.',
 'Day 1: Arrive Kochi, Fort Kochi walk and Kathakali show
Day 2: Drive to Munnar, tea museum
Day 3: Eravikulam National Park and tea gardens
Day 4: Alleppey houseboat with overnight stay
Day 5: Kumarakom bird sanctuary
Day 6: Departure from Kochi',
 'Hotel and houseboat stay (5 nights)
All meals on houseboat, breakfast elsewhere
Private cab for the whole trip
Entry tickets listed in itinerary',
 'Flights
Personal expenses
Ayurvedic spa treatments',
 'Pack a light jacket for Munnar evenings
Carry mosquito repellent for the backwaters
Dress modestly when visiting temples',
 'September to March', 27499.00, 6, 12, DATE '2026-01-01', DATE '2027-12-31',
 'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944', TRUE),

(2, 'Gokarna Coastal Trek', 'Karnataka', 'Adventure',
 'A beach-to-beach trek along quiet coves and cliffs.',
 'Trek the five-beach trail from Kudle to Paradise beach, camp under the stars and visit the ancient Mahabaleshwar temple.',
 'Day 1: Arrive Gokarna, Mahabaleshwar temple
Day 2: Kudle - Om - Half Moon beach trek
Day 3: Paradise beach, kayaking, beach camp
Day 4: Mirjan fort and departure',
 'Beach cottage and tent stay (3 nights)
Breakfast and dinner
Certified trek guide
Kayaking session',
 'Travel to Gokarna
Lunch
Personal trekking gear',
 'Wear proper trekking shoes - trails are rocky
Carry at least 2 litres of water per person
Avoid swimming after sunset',
 'October to March', 9999.00, 4, 15, DATE '2026-01-01', DATE '2027-12-31',
 'https://images.unsplash.com/photo-1560179406-1c6c60e0dc76', TRUE),

(2, 'Royal Rajasthan Circuit', 'Rajasthan', 'Heritage',
 'Forts, palaces and desert dunes across Jaipur, Jodhpur and Jaisalmer.',
 'Live like royalty on a heritage circuit: the pink city of Jaipur, the blue city of Jodhpur and a night under desert stars in Jaisalmer.',
 'Day 1: Arrive Jaipur, City Palace and Hawa Mahal
Day 2: Amber Fort and local bazaars
Day 3: Drive to Jodhpur, Mehrangarh Fort
Day 4: Drive to Jaisalmer, Patwon ki Haveli
Day 5: Sam sand dunes, camel safari and desert camp
Day 6: Jaisalmer Fort, departure',
 'Heritage hotels and desert camp (5 nights)
Breakfast and dinner
AC vehicle with driver
Camel safari and cultural evening',
 'Flights
Monument camera fees
Tips for guides',
 'Desert nights are cold - carry warm layers
Bargain politely in local markets
Stay hydrated during the day',
 'October to March', 32999.00, 6, 16, DATE '2026-01-01', DATE '2027-12-31',
 'https://images.unsplash.com/photo-1477587458883-47145ed94245', TRUE),

(2, 'Gujarat Culture Trail', 'Gujarat', 'Culture',
 'The white desert of Kutch, Gir lions and the Statue of Unity.',
 'See the Rann of Kutch glow under the full moon, spot Asiatic lions in Gir and explore the stepwells and crafts of Gujarat.',
 'Day 1: Arrive Ahmedabad, Sabarmati Ashram and old city walk
Day 2: Adalaj stepwell, drive to Statue of Unity
Day 3: Drive to Gir, evening at leisure
Day 4: Gir jungle safari
Day 5: Fly or drive to Bhuj, craft villages
Day 6: Rann of Kutch white desert, departure',
 'Hotels (5 nights)
Breakfast daily
AC vehicle with driver
Gir safari permit',
 'Flights
Lunch and dinner
Rann Utsav tent upgrade',
 'Carry valid photo ID for permits in Kutch
Gir safari slots sell out - book early
Gujarat is a dry state',
 'November to February', 24999.00, 6, 14, DATE '2026-01-01', DATE '2027-12-31',
 '/images/gujarat.jpeg', FALSE);

INSERT INTO bookings (user_id, package_id, travel_date, travelers, total_amount, contact_phone, status) VALUES
(3, 1, DATE '2026-02-14', 2, 37998.00, '9000000003', 'COMPLETED');

INSERT INTO reviews (user_id, package_id, rating, comment) VALUES
(3, 1, 5, 'Beautiful beaches, a great guide and the sunset cruise was the highlight of our trip!');

UPDATE tour_packages SET rating_avg = 5.00, rating_count = 1 WHERE id = 1;
