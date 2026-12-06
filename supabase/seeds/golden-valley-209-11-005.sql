-- Plants APN 209-11-005 (2.06 acres, Golden Valley, Mohave County, AZ) as three
-- published listings (RA-1001, RA-1002, RA-1003) with the five photos that ship
-- in /public/listings/golden-valley-209-11-005.
--
-- Run in the Supabase SQL editor AFTER both migrations in supabase/migrations.
-- Safe to run twice: existing codes are left untouched.
-- To unpublish or edit a listing later, use /ra-admin.

insert into public.parcels (
  code, name, status, state, county, address, apn, acreage, price,
  description, badges, zoning, utilities, road_access,
  photos, financing_available, down_payment, monthly_payment, term_months,
  doc_fee, monthly_note_fee, annual_property_tax, map_url,
  is_active, sort_order
)
select
  v.code,
  '2.06 Acres in Golden Valley, AZ: $100 Down',
  'for_sale', 'AZ', 'Mohave County', 'Sheldon Dr, Golden Valley, AZ', '209-11-005', 2.06, 6500,
  E'2.06 acres of open desert land in Golden Valley, Mohave County, Arizona (APN 209-11-005), on Sheldon Dr. '
  'The property is about 17.5 miles (23 minutes) from Kingman by road, with Interstate 40 nearby, and has wide mountain views.\n\n'
  'Buy for cash at $6,500, or start with $100 down and make 60 monthly payments of $160. '
  'Purchases through our owner-financing plan include a 60-day money-back guarantee. All terms are stated in the purchase agreement before you sign.',
  array['$100 Down', '60-Day Guarantee'], null, null, 'Sheldon Dr',
  array[
    '/listings/golden-valley-209-11-005/1.jpg',
    '/listings/golden-valley-209-11-005/2.jpg',
    '/listings/golden-valley-209-11-005/3.jpg',
    '/listings/golden-valley-209-11-005/4.jpg',
    '/listings/golden-valley-209-11-005/5.jpg'
  ],
  true, 100, 160, 60,
  120, 10, 12.62, 'https://maps.app.goo.gl/423xe4PgKnricwVz7',
  true, v.sort_order
from (values ('RA-1001', 1), ('RA-1002', 2), ('RA-1003', 3)) as v(code, sort_order)
on conflict (code) do nothing;
