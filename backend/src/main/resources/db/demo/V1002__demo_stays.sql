-- Demo hotel partner (password Demo@1234) with fictional stays near the Explore nearby places.
INSERT INTO users (full_name, username, email, phone, password_hash, role, company_name) VALUES
('Sampige Stays', 'stays', 'stays@travvy.example', '9000000005', '$2a$12$2RPttVehjpAxwOcYYTtgtOwwYkKnVr96TbEvDvN0BNfX4CgBgpdTC', 'HOTEL', 'Sampige Stays');

INSERT INTO hotels (owner_id, kind, city, name, stars, lat, lng, address, phone, check_in, check_out, amenities, house_rules, description, verified) VALUES
((SELECT id FROM users WHERE username = 'stays'), 'HOTEL', 'Bengaluru', 'Sampige Residency Yeshwanthpur', 3, 13.0171, 77.5536,
 'Off Tumkur Road, near Sandal Soap Factory metro', '9000000051', '12:00', '11:00',
 'Wi-Fi, AC, 24-hour front desk, Lift, Parking, Hot water',
 'Valid photo ID for every adult at check-in. No smoking in rooms.',
 'A simple, clean business hotel a short walk from Orion Mall, ISKCON and the Green Line metro.', TRUE),
((SELECT id FROM users WHERE username = 'stays'), 'HOMESTAY', 'Bengaluru', 'Malleshwaram Courtyard Homestay', NULL, 13.0030, 77.5705,
 '11th Cross, Malleshwaram', '9000000052', '13:00', '11:00',
 'Wi-Fi, Home-cooked breakfast, Kitchen access, Terrace',
 'Family home: quiet hours after 10 pm. Vegetarian kitchen.',
 'Rooms in an old Malleshwaram family home, close to Sampige Road, the 8th Cross market and CTR.', TRUE),
((SELECT id FROM users WHERE username = 'stays'), 'HOSTEL', 'Bengaluru', 'Majestic Backpackers', NULL, 12.9772, 77.5739,
 'Near Kempegowda bus station, Gandhi Nagar', '9000000053', '14:00', '11:00',
 'Wi-Fi, Lockers, Common room, AC dorms',
 'Ages 18+. Lockers need your own padlock.',
 'Budget beds next to the city bus and train stations and the Majestic metro interchange.', FALSE);

INSERT INTO rooms (hotel_id, name, beds, capacity, price_per_night, weekend_price, breakfast_included, total_rooms) VALUES
((SELECT id FROM hotels WHERE name LIKE 'Sampige%'),     'Standard double',  '1 queen bed',          2, 2200, 2600, FALSE, 8),
((SELECT id FROM hotels WHERE name LIKE 'Sampige%'),     'Family room',      '1 queen + 1 single',   3, 3200, 3600, TRUE,  3),
((SELECT id FROM hotels WHERE name LIKE 'Malleshwaram%'), 'Garden room',     '1 double bed',         2, 2800, NULL, TRUE,  2),
((SELECT id FROM hotels WHERE name LIKE 'Malleshwaram%'), 'Terrace suite',   '1 king bed + sofa bed', 4, 4200, NULL, TRUE,  1),
((SELECT id FROM hotels WHERE name LIKE 'Majestic%'),    'Bed in 6-bed dorm', '1 bunk bed',          1, 650,  750,  FALSE, 12),
((SELECT id FROM hotels WHERE name LIKE 'Majestic%'),    'Private twin',     '2 single beds',        2, 1600, 1800, FALSE, 4);
