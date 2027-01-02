-- DEMO DATA ONLY: made-up agencies around the world (no real business, address or number) and where their trips start. Password: Demo@1234
INSERT INTO agencies (user_id, about, address, city, country, phone, languages, since_year, lat, lng, verified) VALUES
((SELECT id FROM users WHERE username = 'coastal'), 'Beaches, hills and long-haul trips, planned by people who have been there.', 'Sample address, Panaji, Goa', 'Panaji', 'India', '9000000002', 'English, Hindi, Konkani', 2012, 15.4989, 73.8278, TRUE);

INSERT INTO users (full_name, username, email, phone, password_hash, role, company_name) VALUES ('Sam Albion', 'albion', 'albion@travvy.example', NULL, '$2a$12$2RPttVehjpAxwOcYYTtgtOwwYkKnVr96TbEvDvN0BNfX4CgBgpdTC', 'AGENCY', 'Albion Rail Journeys');
INSERT INTO agencies (user_id, about, address, city, country, phone, languages, since_year, lat, lng, verified) SELECT id, 'Small-group city breaks by train. No airports, no rush.', 'Sample address, near St Pancras, London', 'London', 'United Kingdom', '+44 20 7946 0123', 'English, French', 2011, 51.5308, -0.1238, TRUE FROM users WHERE username = 'albion';
INSERT INTO tour_packages (agency_id, name, location, start_from, category, summary, description, itinerary, inclusions, exclusions, travel_tips, price, duration_days, max_group, available_from, available_to, image_url, lat, lng) SELECT id, 'Paris Weekend by Train', 'Paris, France', 'London, United Kingdom', 'Culture', 'City to city by rail, with a river walk and a market morning.', 'City to city by rail, with a river walk and a market morning. You meet your guide in London and come back there at the end.', 'Day 1: Morning train from London, walk along the Seine
Day 2: Market breakfast, Montmartre, free evening
Day 3: Museum morning, afternoon train home', 'Hotel stay
Daily breakfast
Local guide
Return train from London', 'Visa fees
Travel insurance
Other meals', 'Check passport validity and visa rules before booking
Buy travel insurance that covers medical care abroad', 58999, 3, 12, DATE '2026-01-01', DATE '2027-12-31', 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34', 48.8566, 2.3522 FROM users WHERE username = 'albion';

INSERT INTO users (full_name, username, email, phone, password_hash, role, company_name) VALUES ('Wanjiru Roads', 'savanna', 'savanna@travvy.example', NULL, '$2a$12$2RPttVehjpAxwOcYYTtgtOwwYkKnVr96TbEvDvN0BNfX4CgBgpdTC', 'AGENCY', 'Savanna Roads Safaris');
INSERT INTO agencies (user_id, about, address, city, country, phone, languages, since_year, lat, lng, verified) SELECT id, 'Local guides and small vehicles, with pick-up in Nairobi.', 'Sample address, Westlands, Nairobi', 'Nairobi', 'Kenya', '+254 20 0000000', 'English, Swahili', 2008, -1.2676, 36.8108, TRUE FROM users WHERE username = 'savanna';
INSERT INTO tour_packages (agency_id, name, location, start_from, category, summary, description, itinerary, inclusions, exclusions, travel_tips, price, duration_days, max_group, available_from, available_to, image_url, lat, lng) SELECT id, 'Mara Weekend from Nairobi', 'Masai Mara, Kenya', 'Nairobi, Kenya', 'Wildlife', 'Two nights in camp and three game drives, by road from the city.', 'Two nights in camp and three game drives, by road from the city. You meet your guide in Nairobi and come back there at the end.', 'Day 1: Drive from Nairobi, evening game drive
Day 2: Full day in the reserve
Day 3: Sunrise drive, back to Nairobi', 'Hotel stay
Daily breakfast
Local guide
Return road transfer from Nairobi', 'Visa fees
Travel insurance
Other meals', 'Check passport validity and visa rules before booking
Buy travel insurance that covers medical care abroad', 46500, 3, 6, DATE '2026-01-01', DATE '2027-12-31', 'https://images.unsplash.com/photo-1516426122078-c23e76319801', -1.4061, 35.0081 FROM users WHERE username = 'savanna';

INSERT INTO users (full_name, username, email, phone, password_hash, role, company_name) VALUES ('Lucia Footpath', 'andes', 'andes@travvy.example', NULL, '$2a$12$2RPttVehjpAxwOcYYTtgtOwwYkKnVr96TbEvDvN0BNfX4CgBgpdTC', 'AGENCY', 'Andes Footpath Travel');
INSERT INTO agencies (user_id, about, address, city, country, phone, languages, since_year, lat, lng, verified) SELECT id, 'Walking trips at an easy pace, with time to get used to the height.', 'Sample address, Miraflores, Lima', 'Lima', 'Peru', '+51 1 000 0000', 'Spanish, English', 2015, -12.1211, -77.0297, TRUE FROM users WHERE username = 'andes';
INSERT INTO tour_packages (agency_id, name, location, start_from, category, summary, description, itinerary, inclusions, exclusions, travel_tips, price, duration_days, max_group, available_from, available_to, image_url, lat, lng) SELECT id, 'Sacred Valley from Lima', 'Cusco, Peru', 'Lima, Peru', 'Adventure', 'Flight up, gentle walks, and a morning at Machu Picchu.', 'Flight up, gentle walks, and a morning at Machu Picchu. You meet your guide in Lima and come back there at the end.', 'Day 1: Fly from Lima, rest in Cusco
Day 2: Pisac market and terraces
Day 3: Ollantaytambo and the evening train
Day 4: Machu Picchu at opening time
Day 5: Fly back to Lima', 'Hotel stay
Daily breakfast
Local guide
Return flight Lima to Cusco', 'Visa fees
Travel insurance
Other meals', 'Check passport validity and visa rules before booking
Buy travel insurance that covers medical care abroad', 98000, 5, 10, DATE '2026-01-01', DATE '2027-12-31', 'https://images.unsplash.com/photo-1526392060635-9d6019884377', -13.5319, -71.9675 FROM users WHERE username = 'andes';

INSERT INTO users (full_name, username, email, phone, password_hash, role, company_name) VALUES ('Haru Lane', 'lantern', 'lantern@travvy.example', NULL, '$2a$12$2RPttVehjpAxwOcYYTtgtOwwYkKnVr96TbEvDvN0BNfX4CgBgpdTC', 'AGENCY', 'Lantern Lane Tours');
INSERT INTO agencies (user_id, about, address, city, country, phone, languages, since_year, lat, lng, verified) SELECT id, 'Food walks and quiet temples around Kansai.', 'Sample address, Kita-ku, Osaka', 'Osaka', 'Japan', '+81 6 0000 0000', 'Japanese, English', 2019, 34.7055, 135.4983, FALSE FROM users WHERE username = 'lantern';
INSERT INTO tour_packages (agency_id, name, location, start_from, category, summary, description, itinerary, inclusions, exclusions, travel_tips, price, duration_days, max_group, available_from, available_to, image_url, lat, lng) SELECT id, 'Kyoto Two-Day Temple Walk', 'Kyoto, Japan', 'Osaka, Japan', 'Heritage', 'Early gates, old lanes and a tea house, by train from Osaka.', 'Early gates, old lanes and a tea house, by train from Osaka. You meet your guide in Osaka and come back there at the end.', 'Day 1: Train from Osaka, Fushimi Inari and Gion
Day 2: Arashiyama early, tea house, train back', 'Hotel stay
Daily breakfast
Local guide
Return train from Osaka', 'Visa fees
Travel insurance
Other meals', 'Check passport validity and visa rules before booking
Buy travel insurance that covers medical care abroad', 27500, 2, 8, DATE '2026-01-01', DATE '2027-12-31', 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e', 35.0116, 135.7681 FROM users WHERE username = 'lantern';
