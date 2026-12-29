-- Finished sample bookings that were "paid" with the demo checkout, so the payout screens have something to show.
INSERT INTO bookings (user_id, package_id, travel_date, travelers, total_amount, contact_phone, status, created_at)
SELECT (SELECT id FROM users WHERE username = 'sample-meera'), p.id, CURRENT_DATE - 40, 2, p.price * 2, '-', 'COMPLETED', now() - interval '60 days'
FROM tour_packages p JOIN users u ON u.id = p.agency_id WHERE u.username = 'coastal' ORDER BY p.id LIMIT 1;

INSERT INTO stay_bookings (user_id, room_id, check_in, check_out, rooms, guests, total_amount, contact_phone, status, created_at)
SELECT (SELECT id FROM users WHERE username = 'sample-karthik'), r.id, CURRENT_DATE - 12, CURRENT_DATE - 10, 1, 2, r.price_per_night * 2, '-', 'COMPLETED', now() - interval '20 days'
FROM rooms r WHERE r.name IN ('Garden room', 'Family room');

INSERT INTO vehicle_bookings (user_id, vehicle_id, start_at, end_at, units, total_amount, deposit, contact_phone, status, created_at)
SELECT (SELECT id FROM users WHERE username = 'sample-farhan'), v.id, now() - interval '9 days', now() - interval '8 days', 1, v.price_per_day, v.deposit, '-', 'COMPLETED', now() - interval '15 days'
FROM vehicles v WHERE v.model = 'Hyundai i20 (self-drive)';

INSERT INTO payments (user_id, booking_kind, booking_id, amount_paise, provider, order_id, payment_id, status, created_at, paid_at, commission_bp)
SELECT b.user_id, b.kind, b.id, (b.total_amount * 100)::bigint, 'DEMO', 'demo_sample_' || b.kind || b.id, 'demo_sample_pay_' || b.kind || b.id, 'PAID', b.created_at, b.created_at, 1000
FROM (SELECT 'PACKAGE' AS kind, id, user_id, total_amount, created_at, contact_phone, status FROM bookings
      UNION ALL SELECT 'STAY', id, user_id, total_amount, created_at, contact_phone, status FROM stay_bookings
      UNION ALL SELECT 'RENTAL', id, user_id, total_amount, created_at, contact_phone, status FROM vehicle_bookings) b
JOIN users u ON u.id = b.user_id
WHERE u.username IN ('sample-meera', 'sample-karthik', 'sample-farhan') AND b.contact_phone = '-' AND b.status = 'COMPLETED';
