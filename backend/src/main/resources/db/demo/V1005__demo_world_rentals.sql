-- Fictional rental shops around the world, marked as such in their descriptions.
INSERT INTO rental_shops (owner_id, city, name, lat, lng, address, phone, open_hours, description, verified)
SELECT u.id, s.city, s.name, s.lat, s.lng, s.address, '9000000061', s.hours, 'A fictional shop, here to show how Travvy works around the world.', TRUE
FROM users u, (VALUES
 ('Dubai',     'Marina Car Club',     25.0805, 55.1403, 'Marina Walk, Dubai Marina',         '8 am – 10 pm, every day'),
 ('Cape Town', 'Two Oceans Car Hire', -33.9180, 18.4233, 'Near Long Street, city centre',     '8 am – 6 pm, every day'),
 ('Paris',     'Seine Scooters',      48.8570, 2.3010,  '7th arrondissement, by the river',  '9 am – 7 pm, closed Sundays'),
 ('Bali',      'Ubud Wheels',         -8.5069, 115.2625, 'Jalan Raya Ubud',                  '8 am – 8 pm, every day')
) s(city, name, lat, lng, address, hours) WHERE u.username = 'sample-wayfarer';

INSERT INTO vehicles (shop_id, type, model, seats, price_per_hour, price_per_day, deposit, min_hours, licence_required, includes, units)
SELECT s.id, v.type, v.model, v.seats, v.hour, v.day, v.deposit, v.min_hours, v.licence, v.includes, v.units
FROM (VALUES
 ('Ubud Wheels',         'SCOOTER',         'Honda Vario 160',            2, 130::numeric, 700,  2500,  2,  TRUE,  '2 helmets, raincoat',              8),
 ('Ubud Wheels',         'MOTORBIKE',       'Kawasaki W175',              2, 260,          1500, 6000,  3,  TRUE,  '2 helmets',                        2),
 ('Seine Scooters',      'SCOOTER',         'Vespa Primavera 125',        2, 1300,         5200, 45000, 2,  TRUE,  '2 helmets, lock, insurance',       4),
 ('Two Oceans Car Hire', 'CAR',             'Toyota Corolla (self-drive)', 5, NULL,        3400, 20000, 24, TRUE,  '200 km/day, fuel not included',    3),
 ('Marina Car Club',     'CAR_WITH_DRIVER', 'Lexus ES with driver',       4, 3200,         21000, 0,    3,  FALSE, 'Driver, fuel, tolls and water',    2),
 ('Marina Car Club',     'CAR',             'Nissan Sunny (self-drive)',  5, NULL,         3000, 25000, 24, TRUE,  '250 km/day, basic insurance',      5)
) v(shop, type, model, seats, hour, day, deposit, min_hours, licence, includes, units)
JOIN rental_shops s ON s.name = v.shop;
