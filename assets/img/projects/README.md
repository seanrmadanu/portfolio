# Project screenshots

Drop images for a case study into the folder named after its slug:

    moneyapp/  nova/  racing-trainer/  air-mouse/  student-bazaar/  productivity/

Then:

    python3 tools/optimise.py     # resizes to 1200px and converts to WebP
    python3 tools/build.py .      # a "Screens" section appears on that page

Order is by filename, so prefix with `01-`, `02-` to control it.

To caption them, add `captions.txt` in the same folder, one line per file:

    01-budget-screen.webp | Fixed expenses reserved before allocation
    02-receipt-scan.webp  | On-device text recognition on a receipt

Without a caption the filename stem is used, so name files descriptively.
The caption is also the alt text — write it for someone who cannot see it.

A folder with no images renders no section, so these can land one at a time.
