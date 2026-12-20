-- Spice Garden: the BoloLine demo restaurant (fictional, Sugar Land, TX).
--
-- Apply in Supabase → SQL Editor, AFTER 20261220000001_core.sql: paste this
-- whole file and run it.
--
-- Everything here is demo data. The street address is fictional and the menu
-- prices are examples. Keep this file in sync with test/fixtures/spice-garden.ts.
--
-- Demo business id: 00000000-0000-4000-8000-000000000001
--
-- Safe to run again (idempotent):
--   * the business and its business_knowledge row are upserted;
--   * the menu (catalog_items) of the demo business is replaced with the
--     16 items below, so a re-seed resets the demo menu;
--   * status, plan and created_at of the business are kept on a re-run, so a
--     later switch to 'live' is not undone.
--
-- No phone_numbers or users rows are created here. Run
-- `npm run sync:agent -- --phone +1XXXXXXXXXX` to create the phone row and the
-- ElevenLabs agent (M2.5).

begin;

-- Business ------------------------------------------------------------------
insert into public.businesses
  (id, name, type, address, timezone, primary_language, offered_languages, plan, status, is_demo)
values
  ('00000000-0000-4000-8000-000000000001'::uuid,
   'Spice Garden',
   'restaurant',
   '1234 Demo Drive, Sugar Land, TX 77479',
   'America/Chicago',
   'es',
   array['en', 'hi', 'ur', 'es', 'vi', 'zh']::text[],
   'founding',
   'setup',
   true)
on conflict (id) do update set
  name              = excluded.name,
  type              = excluded.type,
  address           = excluded.address,
  timezone          = excluded.timezone,
  primary_language  = excluded.primary_language,
  offered_languages = excluded.offered_languages,
  is_demo           = excluded.is_demo;

-- Knowledge: hours, FAQs and notes ------------------------------------------
insert into public.business_knowledge (business_id, hours, faqs, notes)
values (
  '00000000-0000-4000-8000-000000000001'::uuid,
  '{
    "mon": [["11:00", "22:00"]],
    "tue": [["11:00", "22:00"]],
    "wed": [["11:00", "22:00"]],
    "thu": [["11:00", "22:00"]],
    "fri": [["11:00", "22:00"]],
    "sat": [["11:00", "22:00"]],
    "sun": [["11:00", "22:00"]]
  }'::jsonb,
  '[
    {
      "q": "Where do I park?",
      "a": "There is free parking in the lot in front of the restaurant."
    },
    {
      "q": "Do you have vegetarian or halal options?",
      "a": "Yes. We have vegetarian dishes, and all of our meat is halal."
    },
    {
      "q": "Do you cater for parties of 40?",
      "a": "Yes. We take catering orders for 40 or more people. Leave your date and head count and the owner will call you back."
    }
  ]'::jsonb,
  'Phone requests are for pickup only. We do not take delivery orders by phone. No payment is taken over the phone.'
)
on conflict (business_id) do update set
  hours      = excluded.hours,
  faqs       = excluded.faqs,
  notes      = excluded.notes,
  updated_at = now();

-- Menu (16 items) -----------------------------------------------------------
delete from public.catalog_items
where business_id = '00000000-0000-4000-8000-000000000001'::uuid;

insert into public.catalog_items (business_id, name, description, price_cents, category, active)
values
  -- Starters
  ('00000000-0000-4000-8000-000000000001'::uuid,
   'Vegetable Samosa',
   'Two crispy pastries filled with spiced potatoes and peas. Vegetarian.',
   599, 'Starters', true),
  ('00000000-0000-4000-8000-000000000001'::uuid,
   'Onion Bhaji',
   'Crispy spiced onion fritters. Vegetarian.',
   649, 'Starters', true),
  ('00000000-0000-4000-8000-000000000001'::uuid,
   'Chicken 65',
   'Spicy fried chicken bites with curry leaves. Halal.',
   999, 'Starters', true),
  -- Mains
  ('00000000-0000-4000-8000-000000000001'::uuid,
   'Butter Chicken',
   'Tandoori chicken in a creamy tomato and butter gravy. Halal.',
   1499, 'Mains', true),
  ('00000000-0000-4000-8000-000000000001'::uuid,
   'Chicken Biryani',
   'Fragrant basmati rice with spiced chicken. Halal.',
   1399, 'Mains', true),
  ('00000000-0000-4000-8000-000000000001'::uuid,
   'Vegetable Biryani',
   'Fragrant basmati rice with mixed vegetables. Vegetarian.',
   1199, 'Mains', true),
  ('00000000-0000-4000-8000-000000000001'::uuid,
   'Palak Paneer',
   'Cottage cheese cubes in a creamy spinach gravy. Vegetarian.',
   1299, 'Mains', true),
  ('00000000-0000-4000-8000-000000000001'::uuid,
   'Lamb Rogan Josh',
   'Slow-cooked lamb in a rich spiced gravy. Halal.',
   1699, 'Mains', true),
  ('00000000-0000-4000-8000-000000000001'::uuid,
   'Chana Masala',
   'Chickpeas in a spiced tomato and onion gravy. Vegetarian.',
   1099, 'Mains', true),
  -- Breads
  ('00000000-0000-4000-8000-000000000001'::uuid,
   'Garlic Naan',
   'Tandoor-baked flatbread with garlic and butter. Vegetarian.',
   349, 'Breads', true),
  ('00000000-0000-4000-8000-000000000001'::uuid,
   'Butter Naan',
   'Soft tandoor-baked flatbread brushed with butter. Vegetarian.',
   299, 'Breads', true),
  ('00000000-0000-4000-8000-000000000001'::uuid,
   'Tandoori Roti',
   'Whole wheat flatbread baked in the tandoor. Vegetarian.',
   249, 'Breads', true),
  -- Sides
  ('00000000-0000-4000-8000-000000000001'::uuid,
   'Raita',
   'Cool yogurt with cucumber and spices. Vegetarian.',
   299, 'Sides', true),
  ('00000000-0000-4000-8000-000000000001'::uuid,
   'Mango Chutney',
   'Sweet and tangy mango relish. Vegetarian.',
   199, 'Sides', true),
  -- Drinks
  ('00000000-0000-4000-8000-000000000001'::uuid,
   'Mango Lassi',
   'Sweet mango yogurt drink. Vegetarian.',
   449, 'Drinks', true),
  ('00000000-0000-4000-8000-000000000001'::uuid,
   'Masala Chai',
   'Spiced Indian tea with milk. Vegetarian.',
   249, 'Drinks', true);

commit;
