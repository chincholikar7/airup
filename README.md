# AirUP — airup.space

Upload everything in this folder to the root of the GitHub repository behind airup.space
(replace the old files). GitHub Pages serves `index.html`; `CNAME` keeps the domain.

## Privacy
- Each studio signs in and gets its own space in Supabase. Row-level security (see `_setup/supabase.sql`)
  stops anyone reading another studio's space.
- No client data is in this code. New studios start empty, with an optional fictional sample project.
- The starter rate card has items, specs and measurement rules but no rates.
- Your own clients, rates and quotation wording live only in your space (import `airup_my_data.json` once;
  never put that file in this repository).

## Airavarta Studio link (your Mac only)
Quotes › Studio link › Connect Studio (http://localhost:8765), in Chrome on the Mac that runs Studio.
SketchUp "Send to Quotation" pushes land as priced quotations; Studio quotations sync both ways;
the rate card is shared with Studio's data/ratecard.json. AIRA uses OmniRoute through Studio while connected.
Other users never see this: it runs in your browser against your own computer.
