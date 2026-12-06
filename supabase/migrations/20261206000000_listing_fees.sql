-- Extra listing facts shown with the financing terms and property details.
alter table public.parcels
  add column doc_fee numeric(10,2) check (doc_fee is null or doc_fee >= 0),
  add column monthly_note_fee numeric(10,2) check (monthly_note_fee is null or monthly_note_fee >= 0),
  add column annual_property_tax numeric(10,2) check (annual_property_tax is null or annual_property_tax >= 0),
  add column map_url text check (map_url is null or map_url ~* '^https://');
