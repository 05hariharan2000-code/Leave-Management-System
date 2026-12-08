CREATE TABLE holidays (
    id SERIAL PRIMARY KEY,
    holiday_date DATE UNIQUE NOT NULL,
    holiday_name VARCHAR(100) NOT NULL
);

SELECT * FROM holidays;

INSERT INTO holidays (holiday_date, holiday_name)
VALUES
('2026-12-25', 'Christmas'),
('2027-01-01', 'New Year'),
('2027-01-14', 'Pongal')
ON CONFLICT (holiday_date) DO NOTHING;


SELECT * FROM holidays ORDER BY holiday_date;