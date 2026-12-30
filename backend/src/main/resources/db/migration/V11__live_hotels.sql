-- Live hotels and guest houses in Explore, and ways to contact a place
ALTER TABLE places DROP CONSTRAINT IF EXISTS places_category_check;
ALTER TABLE places ADD CONSTRAINT places_category_check
    CHECK (category IN ('SIGHT','STAY','TEMPLE','MALL','FOOD','PARK','MARKET','TRANSIT','HEALTH'));
ALTER TABLE places ADD COLUMN website VARCHAR(300);
ALTER TABLE places ADD COLUMN phone VARCHAR(60);

-- the lookup now also asks for hotels and more restaurants, so every square is looked up again
DELETE FROM place_squares;
