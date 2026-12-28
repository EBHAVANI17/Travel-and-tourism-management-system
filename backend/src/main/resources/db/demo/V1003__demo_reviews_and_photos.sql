-- Sample travellers and reviews for the demo site, marked "(sample)" so nobody takes them for real ones.
-- They cannot sign in. Photos for the demo hotels are stock pictures of the same kind of stay.
INSERT INTO users (full_name, username, email, password_hash, role) VALUES
('Meera (sample)', 'sample-meera', 'sample-meera@travvy.example', '!sample', 'TRAVELER'),
('Karthik (sample)', 'sample-karthik', 'sample-karthik@travvy.example', '!sample', 'TRAVELER'),
('Farhan (sample)', 'sample-farhan', 'sample-farhan@travvy.example', '!sample', 'TRAVELER'),
('Divya (sample)', 'sample-divya', 'sample-divya@travvy.example', '!sample', 'TRAVELER'),
('Joseph (sample)', 'sample-joseph', 'sample-joseph@travvy.example', '!sample', 'TRAVELER'),
('Ananya (sample)', 'sample-ananya', 'sample-ananya@travvy.example', '!sample', 'TRAVELER'),
('Rohan (sample)', 'sample-rohan', 'sample-rohan@travvy.example', '!sample', 'TRAVELER');

INSERT INTO reviews (user_id, package_id, rating, comment, created_at) VALUES
((SELECT id FROM users WHERE username = 'sample-meera'), 2, 5, 'Waking up on the houseboat was worth the trip alone. The driver knew every tea stall in Munnar.', now() - interval '10 days'),
((SELECT id FROM users WHERE username = 'sample-karthik'), 3, 5, 'Four days, four beaches and no phone signal. Exactly what our group needed.', now() - interval '16 days'),
((SELECT id FROM users WHERE username = 'sample-farhan'), 4, 4, 'Long drives, but the Jaisalmer dunes at sunset made up for all of it. Hotels were spotless.', now() - interval '22 days'),
((SELECT id FROM users WHERE username = 'sample-divya'), 5, 5, 'The white desert under a full moon is unreal. Our guide explained every craft village.', now() - interval '28 days'),
((SELECT id FROM users WHERE username = 'sample-joseph'), 2, 4, 'Smooth pick-ups and honest pricing. We paid exactly what the page said.', now() - interval '34 days'),
((SELECT id FROM users WHERE username = 'sample-ananya'), 4, 5, 'My parents are in their sixties and the pace was just right for them.', now() - interval '40 days'),
((SELECT id FROM users WHERE username = 'sample-rohan'), 3, 4, 'The cliff path is harder than it looks, so bring proper shoes. Brilliant views.', now() - interval '46 days');

UPDATE tour_packages p SET rating_avg = r.avg, rating_count = r.n
FROM (SELECT package_id, round(avg(rating), 2) AS avg, count(*) AS n FROM reviews GROUP BY package_id) r
WHERE r.package_id = p.id;

UPDATE hotels SET image_url = 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=1000&q=75&auto=format&fit=crop' WHERE kind = 'HOTEL' AND image_url IS NULL AND owner_id = (SELECT id FROM users WHERE username = 'stays');
UPDATE hotels SET image_url = 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=1000&q=75&auto=format&fit=crop' WHERE kind = 'HOMESTAY' AND image_url IS NULL AND owner_id = (SELECT id FROM users WHERE username = 'stays');
UPDATE hotels SET image_url = 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=1000&q=75&auto=format&fit=crop' WHERE kind = 'HOSTEL' AND image_url IS NULL AND owner_id = (SELECT id FROM users WHERE username = 'stays');
