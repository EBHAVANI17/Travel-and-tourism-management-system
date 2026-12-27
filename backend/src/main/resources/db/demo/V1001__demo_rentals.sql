-- Demo rental partner (password Demo@1234) with fictional shops near the Explore nearby places.
INSERT INTO users (full_name, username, email, phone, password_hash, role, company_name) VALUES
('Namma Wheels Rentals', 'wheels', 'rentals@travvy.example', '9000000004', '$2a$12$2RPttVehjpAxwOcYYTtgtOwwYkKnVr96TbEvDvN0BNfX4CgBgpdTC', 'RENTAL', 'Namma Wheels Rentals');

INSERT INTO rental_shops (owner_id, city, name, lat, lng, address, phone, open_hours, description, verified) VALUES
((SELECT id FROM users WHERE username = 'wheels'), 'Bengaluru', 'Namma Wheels – Yeshwanthpur', 13.0196, 77.5524,
 'Near Yeshwanthpur Circle, Tumkur Road', '9000000041', '7 am – 9 pm, every day',
 'Scooters, bikes and cars a short walk from Sandal Soap Factory and Yeshwanthpur metro. Helmets included.', TRUE),
((SELECT id FROM users WHERE username = 'wheels'), 'Bengaluru', 'Namma Wheels – Malleshwaram', 13.0042, 77.5693,
 '10th Cross, Malleshwaram', '9000000042', '8 am – 8 pm, closed Tuesdays',
 'Scooters and self-drive cars for exploring the city centre.', TRUE),
((SELECT id FROM users WHERE username = 'wheels'), 'Bengaluru', 'Namma Wheels – Majestic', 12.9768, 77.5716,
 'Opposite KSR City railway station', '9000000043', 'Open 24 hours',
 'Cars with a driver for airport runs and day trips, plus scooters.', FALSE);

INSERT INTO vehicles (shop_id, type, model, seats, price_per_hour, price_per_day, deposit, min_hours, licence_required, includes, units) VALUES
((SELECT id FROM rental_shops WHERE name LIKE '%Yeshwanthpur'), 'SCOOTER',   'Honda Activa 6G',       2, 80,   450,  1500, 2, TRUE,  '2 helmets, 120 km/day', 6),
((SELECT id FROM rental_shops WHERE name LIKE '%Yeshwanthpur'), 'MOTORBIKE', 'Royal Enfield Classic 350', 2, 150, 1100, 3000, 3, TRUE, '2 helmets, 150 km/day', 2),
((SELECT id FROM rental_shops WHERE name LIKE '%Yeshwanthpur'), 'CAR',       'Maruti Suzuki Swift (self-drive)', 5, NULL, 1800, 5000, 24, TRUE, '250 km/day, fuel not included', 2),
((SELECT id FROM rental_shops WHERE name LIKE '%Malleshwaram'), 'SCOOTER',   'TVS Jupiter',           2, 75,   420,  1500, 2, TRUE,  '2 helmets, 120 km/day', 4),
((SELECT id FROM rental_shops WHERE name LIKE '%Malleshwaram'), 'CAR',       'Hyundai i20 (self-drive)', 5, NULL, 2000, 5000, 24, TRUE, '250 km/day, fuel not included', 1),
((SELECT id FROM rental_shops WHERE name LIKE '%Majestic'),     'CAR_WITH_DRIVER', 'Toyota Innova Crysta with driver', 7, 400, 3200, 0, 4, FALSE, 'Driver, fuel and 80 km per 8 hours; tolls and parking extra', 3),
((SELECT id FROM rental_shops WHERE name LIKE '%Majestic'),     'SCOOTER',   'Honda Dio',             2, 70,   400,  1500, 2, TRUE,  '2 helmets, 100 km/day', 5);
