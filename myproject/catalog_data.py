"""
Store catalog for Crystal Readymade Garments (Gulmandi, Chhatrapati Sambhajinagar).

Used by:
  - seed_catalog.py                      -> writes categories, brand, products, hero slides into the DB
  - tools/generate_catalog_images.py     -> generates the matching images with the OpenAI Images API

Prices, stock and product names are starting values for the shop owner to edit.
Images live in frontend/public/images and are referenced by relative URL.
"""

STORE = {
    "name": "Crystal Readymade Garments",
    "short_name": "Crystal Readymade",
    "address": "Aurangapura Rd, Gulmandi, Aurangpura, Chhatrapati Sambhajinagar, Maharashtra 431001",
}

# Shared look for every generated image so the whole catalog matches.
STYLE = (
    "Professional e-commerce product photograph. Soft warm cream background (#F8F4EE), "
    "gentle natural daylight, subtle soft shadow, crisp realistic fabric texture, "
    "minimal clean catalog style. No people, no mannequins, no text, no logos, no watermarks."
)

BRAND = {
    "slug": "crystal",
    "name": "Crystal Readymade",
    "description": "Our in-store label: comfortable, durable everyday clothing.",
}

# parent categories --------------------------------------------------------
PARENTS = [
    {
        "slug": "clothing",
        "name": "Clothing",
        "description": "Everyday and occasion wear for kids, babies and women.",
        "image": "/images/categories/clothing.webp",
        "mobile_image": "/images/categories/clothing-mobile.webp",
        "prompt": "A tidy, airy arrangement of colourful folded children's clothes, a small floral frock, "
                  "a denim jacket and a kurta on wooden hangers, all placed in the upper-right part of the frame; "
                  "the lower-left third of the image is plain empty cream background.",
        "mobile_prompt": "A tidy arrangement of colourful folded children's clothes and a small floral frock on a "
                         "wooden hanger in the upper half of the frame; the lower half is plain empty cream background.",
    },
    {
        "slug": "uniforms",
        "name": "School Uniforms",
        "description": "Shirts, trousers, skirts, sportswear and accessories for the school year.",
        "image": "/images/categories/uniforms.webp",
        "mobile_image": "/images/categories/uniforms-mobile.webp",
        "prompt": "Neatly folded school uniform pieces: crisp white shirts, grey trousers, a navy pleated skirt, "
                  "a navy tie and black school shoes, arranged in the upper-right part of the frame; "
                  "the lower-left third of the image is plain empty cream background.",
        "mobile_prompt": "Neatly folded white school shirts, grey trousers and a navy tie stacked in the upper half "
                         "of the frame; the lower half is plain empty cream background.",
    },
]

# child categories -----------------------------------------------------------
CHILDREN = [
    {"slug": "boys-wear", "parent": "clothing", "name": "Boys Wear",
     "description": "T-shirts, shirts, jeans and sets for boys aged 2 to 14.",
     "prompt": "A flat-lay of boys' clothes: a navy polo t-shirt, blue jeans, olive cargo shorts and a checked shirt."},
    {"slug": "girls-wear", "parent": "clothing", "name": "Girls Wear",
     "description": "Frocks, dresses, co-ords and jackets for girls aged 2 to 14.",
     "prompt": "A flat-lay of girls' clothes: a floral cotton frock, a pink t-shirt and leggings set and a denim pinafore dress."},
    {"slug": "baby-infant", "parent": "clothing", "name": "Baby & Infant",
     "description": "Soft cotton rompers, jhablas and sleepsuits for 0 to 24 months.",
     "prompt": "A flat-lay of soft pastel baby clothes: a mint romper, white cotton jhablas, a tiny sleepsuit and small socks."},
    {"slug": "ethnic-festive", "parent": "clothing", "name": "Ethnic & Festive",
     "description": "Kurta sets, lehengas and festive wear for every celebration.",
     "prompt": "A flat-lay of Indian festive children's wear: a cream kurta pyjama set, a rani pink lehenga with golden border and a maroon Nehru jacket."},
    {"slug": "womens-wear", "parent": "clothing", "name": "Women's Wear",
     "description": "Kurtis, tops, night suits and essentials for women.",
     "prompt": "A flat-lay of women's everyday clothes: an indigo printed cotton kurti, black palazzo pants and a rust casual top."},
    {"slug": "school-shirts", "parent": "uniforms", "name": "Shirts & Blouses",
     "description": "White half and full sleeve school shirts in all sizes.",
     "prompt": "A stack of crisp folded white school shirts, half sleeve and full sleeve."},
    {"slug": "school-bottoms", "parent": "uniforms", "name": "Trousers, Skirts & Pinafores",
     "description": "Grey trousers, navy skirts and pinafores.",
     "prompt": "Folded grey school trousers next to a navy pleated school skirt and a navy pinafore."},
    {"slug": "school-sportswear", "parent": "uniforms", "name": "Sports & PE Wear",
     "description": "House-colour sports T-shirts and track pants.",
     "prompt": "Folded plain sports t-shirts in red, blue, green and yellow house colours beside navy track pants."},
    {"slug": "school-accessories", "parent": "uniforms", "name": "Uniform Accessories",
     "description": "Ties, belts, socks and sweaters.",
     "prompt": "School uniform accessories: a rolled navy tie, a black belt, folded white socks and a navy v-neck sweater."},
]

KID_SIZES = "2-3Y, 3-4Y, 5-6Y, 7-8Y, 9-10Y, 11-12Y, 13-14Y"
BABY_SIZES = "0-3M, 3-6M, 6-12M, 12-18M, 18-24M"
WOMEN_SIZES = "S, M, L, XL, XXL"
SCHOOL_SIZES = "20, 22, 24, 26, 28, 30, 32, 34, 36, 38, 40"


def P(slug, category, name, price, description, prompt, specs, tags, quantity, sale_price=None):
    return {
        "slug": slug, "category": category, "name": name, "price": price, "sale_price": sale_price,
        "description": description, "prompt": prompt, "specifications": specs, "tags": tags,
        "quantity": quantity, "image": f"/images/products/{slug}.webp",
    }


PRODUCTS = [
    # ---------------- Boys -------------------------------------------------
    P("boys-navy-pique-polo", "boys-wear", "Boys Cotton Piqué Polo T-Shirt – Navy", 549,
      "A breathable cotton piqué polo with a soft ribbed collar and two-button placket. Holds its shape wash after wash.",
      "A children's half-sleeve cotton piqué polo t-shirt in navy blue, neatly folded flat-lay, centered.",
      {"Fabric": "100% cotton piqué", "Fit": "Regular", "Sizes": KID_SIZES, "Wash care": "Machine wash cold"},
      ["boys", "polo", "cotton", "everyday"], 40, 449),
    P("boys-printed-tee-pack", "boys-wear", "Boys Printed Cotton T-Shirts (Pack of 2)", 699,
      "Two soft round-neck T-shirts with playful prints, made for school-day evenings and weekends.",
      "Two folded children's round-neck cotton t-shirts, one mustard yellow with a small rocket print and one sky blue with stripes, overlapping, centered.",
      {"Fabric": "100% cotton jersey", "Fit": "Regular", "Pack": "2 T-shirts", "Sizes": KID_SIZES},
      ["boys", "t-shirt", "value pack", "cotton"], 35, 599),
    P("boys-stretch-denim-jeans", "boys-wear", "Boys Stretch Denim Jeans – Mid Blue", 899,
      "Comfort-stretch denim with an adjustable inner waistband, so it fits right as they grow.",
      "A pair of children's mid-blue stretch denim jeans, neatly folded, centered.",
      {"Fabric": "Cotton denim with 2% elastane", "Fit": "Slim", "Waist": "Adjustable inner elastic", "Sizes": KID_SIZES},
      ["boys", "jeans", "denim"], 30, 749),
    P("boys-cotton-cargo-shorts", "boys-wear", "Boys Cotton Cargo Shorts – Olive", 599,
      "Easy pull-on cargo shorts with roomy side pockets for everyday play.",
      "A pair of children's olive green cotton cargo shorts with side pockets, flat-lay, centered.",
      {"Fabric": "100% cotton twill", "Waist": "Elasticated with drawcord", "Sizes": KID_SIZES},
      ["boys", "shorts", "summer"], 32),
    P("boys-checked-casual-shirt", "boys-wear", "Boys Checked Casual Shirt – Red & Navy", 749,
      "A smart full-sleeve checked shirt that works for outings, family functions and weekends.",
      "A children's full-sleeve red and navy checked cotton casual shirt, neatly folded with collar visible, centered.",
      {"Fabric": "100% cotton yarn-dyed check", "Sleeve": "Full, roll-up tab", "Sizes": KID_SIZES},
      ["boys", "shirt", "checks", "smart casual"], 25, 649),
    P("boys-hoodie-jogger-set", "boys-wear", "Boys Hooded Sweatshirt & Jogger Set – Grey", 1299,
      "A cosy fleece-backed hoodie with matching joggers for cool mornings and travel.",
      "A children's heather grey hooded sweatshirt and matching jogger pants set, neatly folded side by side, centered.",
      {"Fabric": "Cotton-rich fleece", "Set": "Hoodie + joggers", "Sizes": KID_SIZES},
      ["boys", "winter", "set", "hoodie"], 20, 1099),

    # ---------------- Girls ------------------------------------------------
    P("girls-floral-cotton-frock", "girls-wear", "Girls Floral Cotton Frock – Peach", 799,
      "A light, twirly cotton frock with a soft floral print and a back tie-up sash.",
      "A girl's sleeveless peach cotton frock with a small floral print and a waist sash, laid flat, centered.",
      {"Fabric": "100% cotton", "Lining": "Cotton lined", "Sizes": KID_SIZES},
      ["girls", "frock", "floral", "summer"], 30, 699),
    P("girls-denim-pinafore-dress", "girls-wear", "Girls Denim Pinafore Dress", 899,
      "A soft washed-denim pinafore with front pocket; layer it over any T-shirt.",
      "A girl's light blue washed denim pinafore dress with a front pocket, laid flat, centered.",
      {"Fabric": "Soft cotton denim", "Closure": "Button straps", "Sizes": KID_SIZES},
      ["girls", "dress", "denim"], 22),
    P("girls-tee-leggings-set", "girls-wear", "Girls T-Shirt & Leggings Set – Pink", 649,
      "An easy everyday set: a printed cotton T-shirt with stretchy ankle-length leggings.",
      "A girl's light pink cotton t-shirt with a small heart print and matching dark pink leggings, folded side by side, centered.",
      {"Fabric": "Cotton jersey / cotton-lycra leggings", "Set": "T-shirt + leggings", "Sizes": KID_SIZES},
      ["girls", "set", "everyday"], 35, 549),
    P("girls-tulle-party-gown", "girls-wear", "Girls Tulle Party Gown – Lilac", 1899,
      "A layered tulle gown with a shimmer bodice for birthdays and family functions.",
      "A girl's lilac layered tulle party gown with a subtly sparkling bodice, laid flat with the skirt spread, centered.",
      {"Fabric": "Tulle with satin lining", "Closure": "Back zip", "Sizes": KID_SIZES},
      ["girls", "party wear", "gown"], 12, 1599),
    P("girls-printed-coord-set", "girls-wear", "Girls Printed Top & Shorts Co-ord", 699,
      "A breezy matching top and shorts in soft printed cotton.",
      "A girl's matching co-ord set: a short-sleeve top and shorts in a soft yellow and white gingham print, folded side by side, centered.",
      {"Fabric": "100% cotton", "Set": "Top + shorts", "Sizes": KID_SIZES},
      ["girls", "co-ord", "summer"], 28),
    P("girls-denim-jacket", "girls-wear", "Girls Classic Denim Jacket", 1199,
      "A timeless button-front denim jacket that goes with frocks, jeans and leggings.",
      "A girl's classic mid-blue denim jacket with buttons and chest pockets, laid flat, centered.",
      {"Fabric": "Cotton denim", "Closure": "Button front", "Sizes": KID_SIZES},
      ["girls", "jacket", "denim", "winter"], 18, 999),

    # ---------------- Baby & Infant ------------------------------------------
    P("baby-cotton-romper", "baby-infant", "Baby Cotton Romper – Mint", 499,
      "A soft cotton romper with snap buttons at the bottom for quick changes.",
      "A baby's mint green soft cotton romper with snap buttons, laid flat, centered.",
      {"Fabric": "100% soft cotton", "Closure": "Snap buttons", "Sizes": BABY_SIZES},
      ["baby", "romper", "newborn"], 30, 399),
    P("baby-jhabla-set", "baby-infant", "Baby Cotton Jhabla Set (Pack of 3)", 599,
      "Three gentle, breathable jhablas with front ties, ideal for newborns in Indian weather.",
      "Three small baby cotton jhablas with front ties in white, pale yellow and pale blue, overlapping flat-lay, centered.",
      {"Fabric": "100% muslin cotton", "Pack": "3 jhablas", "Sizes": "0-3M, 3-6M, 6-12M"},
      ["baby", "jhabla", "newborn", "value pack"], 40),
    P("baby-footed-sleepsuit", "baby-infant", "Baby Footed Sleepsuit – Sky Blue", 549,
      "A full-length sleepsuit with covered feet to keep little ones cosy at night.",
      "A baby's sky blue footed sleepsuit with a small cloud print, laid flat, centered.",
      {"Fabric": "Cotton interlock", "Closure": "Front snaps", "Sizes": BABY_SIZES},
      ["baby", "sleepwear"], 25, 449),
    P("baby-girl-frock-bloomer", "baby-infant", "Baby Girl Frock with Bloomer – Rose", 649,
      "A sweet frill frock with matching bloomer for little outings.",
      "A baby girl's rose pink frill frock with a matching bloomer, laid flat, centered.",
      {"Fabric": "100% cotton", "Set": "Frock + bloomer", "Sizes": BABY_SIZES},
      ["baby", "girls", "frock"], 22),
    P("baby-hooded-fleece-jacket", "baby-infant", "Baby Hooded Fleece Jacket – Cream", 799,
      "A soft zip-up fleece jacket with ear-detail hood for chilly days.",
      "A baby's cream soft fleece zip-up jacket with a hood that has small bear ears, laid flat, centered.",
      {"Fabric": "Polyester fleece, cotton lined", "Closure": "Zip", "Sizes": BABY_SIZES},
      ["baby", "winter", "jacket"], 18, 699),

    # ---------------- Ethnic & Festive --------------------------------------
    P("boys-kurta-pyjama-set", "ethnic-festive", "Boys Cotton Kurta Pyjama Set – Cream", 999,
      "A classic cream kurta with subtle self-design and matching pyjama, comfortable for long celebrations.",
      "A boy's cream cotton kurta with subtle self-design and matching white pyjama, neatly folded, centered.",
      {"Fabric": "Cotton", "Set": "Kurta + pyjama", "Sizes": KID_SIZES},
      ["boys", "ethnic", "festive", "kurta"], 25, 849),
    P("boys-kurta-nehru-jacket-set", "ethnic-festive", "Boys Kurta with Nehru Jacket Set – Maroon", 1799,
      "A festive three-piece set: kurta, pyjama and a richly textured maroon Nehru jacket.",
      "A boy's festive set: a cream kurta with a maroon textured Nehru jacket on top and a pyjama, laid flat, centered.",
      {"Fabric": "Cotton silk blend", "Set": "Kurta + jacket + pyjama", "Sizes": KID_SIZES},
      ["boys", "ethnic", "wedding", "festive"], 15, 1499),
    P("girls-lehenga-choli", "ethnic-festive", "Girls Lehenga Choli with Dupatta – Rani Pink", 2499,
      "A flared lehenga with golden border, matching choli and a sheer dupatta for weddings and festivals.",
      "A girl's rani pink flared lehenga with golden zari border, matching choli and a sheer dupatta, laid flat with the skirt spread, centered.",
      {"Fabric": "Art silk with net dupatta", "Set": "Lehenga + choli + dupatta", "Sizes": KID_SIZES},
      ["girls", "ethnic", "lehenga", "wedding"], 10, 1999),
    P("girls-anarkali-kurta-set", "ethnic-festive", "Girls Anarkali Kurta with Leggings – Mustard", 1299,
      "A flowing Anarkali kurta with delicate neckline work, paired with leggings.",
      "A girl's mustard yellow flared Anarkali kurta with light golden neckline embroidery and white leggings, laid flat, centered.",
      {"Fabric": "Cotton blend", "Set": "Kurta + leggings", "Sizes": KID_SIZES},
      ["girls", "ethnic", "kurta", "festive"], 18),
    P("girls-sharara-set", "ethnic-festive", "Girls Kurti & Sharara Set – Mint", 1599,
      "A short embroidered kurti with flared sharara pants and dupatta.",
      "A girl's mint green short embroidered kurti with flared sharara pants and a light dupatta, laid flat, centered.",
      {"Fabric": "Georgette blend", "Set": "Kurti + sharara + dupatta", "Sizes": KID_SIZES},
      ["girls", "ethnic", "sharara", "festive"], 14, 1399),
    P("womens-embroidered-kurta-set", "ethnic-festive", "Women's Embroidered Kurta Set – Teal", 1999,
      "A straight kurta with thread embroidery, matching pants and dupatta for festive days.",
      "A women's teal straight kurta with tonal thread embroidery, matching pants and a dupatta, neatly laid flat, centered.",
      {"Fabric": "Rayon", "Set": "Kurta + pants + dupatta", "Sizes": WOMEN_SIZES},
      ["women", "ethnic", "kurta set", "festive"], 16, 1699),

    # ---------------- Women's -----------------------------------------------
    P("womens-printed-cotton-kurti", "womens-wear", "Women's Printed Cotton Kurti – Indigo", 799,
      "An everyday straight kurti in breathable cotton with a classic indigo print.",
      "A women's indigo blue printed cotton straight kurti with three-quarter sleeves, neatly laid flat, centered.",
      {"Fabric": "100% cotton", "Length": "Knee length", "Sizes": WOMEN_SIZES},
      ["women", "kurti", "cotton", "everyday"], 30, 649),
    P("womens-rayon-palazzo", "womens-wear", "Women's Rayon Palazzo Pants – Black", 599,
      "Flowy, comfortable palazzo pants with an elastic waist; pairs with any kurti.",
      "A pair of women's black rayon palazzo pants, neatly folded, centered.",
      {"Fabric": "Rayon", "Waist": "Elastic with drawstring", "Sizes": WOMEN_SIZES},
      ["women", "palazzo", "bottoms"], 35),
    P("womens-casual-top", "womens-wear", "Women's Casual Top – Rust", 699,
      "A relaxed-fit top with puff sleeves, easy to dress up or down.",
      "A women's rust coloured relaxed casual top with short puff sleeves, neatly laid flat, centered.",
      {"Fabric": "Viscose blend", "Fit": "Relaxed", "Sizes": WOMEN_SIZES},
      ["women", "top", "casual"], 25),
    P("womens-cotton-night-suit", "womens-wear", "Women's Cotton Night Suit – Lavender", 899,
      "A soft printed cotton shirt-and-pyjama night suit for restful sleep.",
      "A women's lavender cotton night suit with a small floral print, button shirt and pyjama, neatly folded, centered.",
      {"Fabric": "100% cotton", "Set": "Shirt + pyjama", "Sizes": WOMEN_SIZES},
      ["women", "nightwear", "cotton"], 20, 749),
    P("womens-leggings-pack", "womens-wear", "Women's Ankle-Length Leggings (Pack of 2)", 499,
      "Stretchy, opaque cotton-lycra leggings in two everyday shades.",
      "Two pairs of women's ankle-length leggings, one black and one off-white, neatly folded and overlapping, centered.",
      {"Fabric": "Cotton lycra", "Pack": "2 leggings", "Sizes": WOMEN_SIZES},
      ["women", "leggings", "value pack"], 40),

    # ---------------- School uniforms (generic) -----------------------------
    P("school-shirt-white-half-sleeve", "school-shirts", "School Shirt – White, Half Sleeve", 399,
      "A crisp, easy-iron white school shirt with a pocket. Available in all school sizes.",
      "A crisp white half-sleeve school shirt with a chest pocket, neatly folded, centered.",
      {"Fabric": "Poly-cotton, easy iron", "Sizes": SCHOOL_SIZES},
      ["uniform", "school", "shirt"], 80),
    P("school-shirt-white-full-sleeve", "school-shirts", "School Shirt – White, Full Sleeve", 449,
      "A full-sleeve white school shirt with buttoned cuffs for winter and formal days.",
      "A crisp white full-sleeve school shirt with buttoned cuffs, neatly folded, centered.",
      {"Fabric": "Poly-cotton, easy iron", "Sizes": SCHOOL_SIZES},
      ["uniform", "school", "shirt"], 60),
    P("school-trousers-grey", "school-bottoms", "School Trousers – Grey", 549,
      "Durable grey school trousers with an adjustable waist and reinforced pockets.",
      "A pair of grey school trousers, neatly folded with a sharp crease, centered.",
      {"Fabric": "Poly-viscose", "Waist": "Adjustable", "Sizes": SCHOOL_SIZES},
      ["uniform", "school", "trousers"], 60),
    P("school-pinafore-navy", "school-bottoms", "School Pinafore – Navy", 599,
      "A box-pleated navy pinafore that stays neat through the school day.",
      "A navy blue box-pleated school pinafore dress, laid flat, centered.",
      {"Fabric": "Poly-viscose", "Sizes": SCHOOL_SIZES},
      ["uniform", "school", "pinafore"], 40),
    P("school-skirt-navy-pleated", "school-bottoms", "School Pleated Skirt – Navy", 499,
      "A knife-pleated navy skirt with an adjustable waist.",
      "A navy blue knife-pleated school skirt, laid flat, centered.",
      {"Fabric": "Poly-viscose", "Waist": "Adjustable", "Sizes": SCHOOL_SIZES},
      ["uniform", "school", "skirt"], 45),
    P("school-sports-tshirt", "school-sportswear", "School Sports T-Shirt – House Colours", 349,
      "A quick-dry sports T-shirt available in red, blue, green and yellow house colours.",
      "Four folded plain round-neck sports t-shirts in red, blue, green and yellow, fanned out in a row, centered.",
      {"Fabric": "Quick-dry polyester", "Colours": "Red, Blue, Green, Yellow", "Sizes": SCHOOL_SIZES},
      ["uniform", "school", "sports", "pe"], 100),
    P("school-track-pants-navy", "school-sportswear", "School Track Pants – Navy", 549,
      "Comfortable navy track pants with white side piping for PE and sports days.",
      "A pair of navy blue track pants with a thin white side stripe, neatly folded, centered.",
      {"Fabric": "Polyester knit", "Waist": "Elastic with drawcord", "Sizes": SCHOOL_SIZES},
      ["uniform", "school", "sports", "track pants"], 60),
    P("school-tie-belt-set", "school-accessories", "School Tie & Belt Set – Navy", 249,
      "A ready-knot navy tie with an adjustable black school belt.",
      "A navy striped ready-knot school tie and a black school belt with a silver buckle, arranged neatly, centered.",
      {"Includes": "1 tie + 1 belt", "Tie": "Elastic ready-knot"},
      ["uniform", "school", "accessories"], 80),
    P("school-socks-pack", "school-accessories", "School Socks – White (Pack of 3)", 199,
      "Cushioned cotton school socks that stay up all day.",
      "Three pairs of white cotton school socks, neatly folded in a row, centered.",
      {"Fabric": "Cotton blend", "Pack": "3 pairs", "Sizes": "Small, Medium, Large"},
      ["uniform", "school", "socks", "value pack"], 120),
    P("school-v-neck-sweater-navy", "school-accessories", "School V-Neck Sweater – Navy", 799,
      "A warm full-sleeve V-neck sweater for the winter term.",
      "A navy blue full-sleeve v-neck knitted school sweater, neatly folded, centered.",
      {"Fabric": "Acrylic wool blend", "Sizes": SCHOOL_SIZES},
      ["uniform", "school", "winter", "sweater"], 40, 699),
]

HERO_SLIDES = [
    {
        "id": 1,
        "title": "Everyday Wear, Made Easy",
        "subtitle": "New season at Crystal Readymade",
        "description": "Comfortable clothing for kids, babies and women, from our Gulmandi store to your door.",
        "buttonText": "Shop Now",
        "buttonLink": "/products",
        "image": "/images/hero/hero-everyday.webp",
        "mobile_image": "/images/hero/hero-everyday-mobile.webp",
        "prompt": "Wide lifestyle product photograph of a light wooden clothing rack with neatly hung colourful children's clothes "
                  "(a peach frock, a denim jacket, a navy polo, a yellow t-shirt) and a small stack of folded clothes on a stool, "
                  "placed on the right half of the frame. The left half is calm, plain warm cream wall with soft daylight, empty for text.",
        "mobile_prompt": "Tall photograph of a light wooden clothing rack with neatly hung colourful children's clothes in the upper half of the frame; "
                         "the lower half is calm plain warm cream background, empty for text.",
    },
    {
        "id": 2,
        "title": "Festive Wear for Little Ones",
        "subtitle": "Celebrate in style",
        "description": "Kurta sets, lehengas and sharara sets for weddings, Diwali and every celebration.",
        "buttonText": "Shop Festive",
        "buttonLink": "/products?category=ethnic-festive",
        "image": "/images/hero/hero-festive.webp",
        "mobile_image": "/images/hero/hero-festive-mobile.webp",
        "prompt": "Wide styled product photograph of Indian children's festive wear: a rani pink lehenga with golden border and a cream kurta "
                  "with maroon Nehru jacket hanging on a brass rail, with a few marigold flowers and a small diya, placed on the right half of the frame. "
                  "The left half is calm, plain warm cream wall with soft daylight, empty for text.",
        "mobile_prompt": "Tall styled photograph of a rani pink children's lehenga and a cream kurta with maroon jacket on hangers with a few marigold flowers, "
                         "in the upper half of the frame; the lower half is calm plain warm cream background, empty for text.",
    },
    {
        "id": 3,
        "title": "Back to School, Sorted",
        "subtitle": "School uniforms & essentials",
        "description": "Shirts, trousers, skirts, sportswear and accessories in every size, all in one place.",
        "buttonText": "Shop Uniforms",
        "buttonLink": "/school-uniforms",
        "image": "/images/hero/hero-school.webp",
        "mobile_image": "/images/hero/hero-school-mobile.webp",
        "prompt": "Wide product photograph of neatly folded school uniforms: white shirts, grey trousers, a navy pleated skirt, a navy tie, "
                  "a pair of black school shoes and a simple school bag, arranged on a light wooden table on the right half of the frame. "
                  "The left half is calm, plain warm cream wall with soft daylight, empty for text.",
        "mobile_prompt": "Tall photograph of neatly folded white school shirts, grey trousers and a navy tie with black school shoes in the upper half "
                         "of the frame; the lower half is calm plain warm cream background, empty for text.",
    },
]

# ---------------- Schools (school-specific uniforms) ------------------------
# Real schools in and around Chhatrapati Sambhajinagar; the name, locality and board are taken
# from public school listings. The uniform items are starting listings for the shop owner to edit.
#
# Logos (frontend/public/images/schools/), downloaded Dec 2026 from each school's own or parent body's
# official site and resized to <= 256 px:
#   kendriya-vidyalaya-aurangabad-cantt.svg  KVS emblem (shared by all KVs), white lettering recoloured
#       navy for a light tile: https://aurangabadcantt.kvs.ac.in/ ->
#       https://cdnbbsr.s3waas.gov.in/s3kv04614dab36dfe637dee1136bb41d72/uploads/2023/04/2023042118.svg
#   nath-valley-school.webp          https://nathvalleyschool.com/NVS_Website/images/NVS-Logo.png
#   stepping-stones-high-school.webp https://www.steppingstoneshighschool.org/assets/frontend/assets/images/stepping-stone-logo.png
#   deogiri-global-academy.webp      https://dga.edu.in/wp-content/uploads/2023/06/DGA-NEW-PNG-LOGO.png
#   riverdale-high-school.webp       https://www.riverdale.ac.in/ (site logo)
#       https://static.wixstatic.com/media/0eaac7_00fddd3d955e4618a58ce98356dc5471~mv2.png
#   podar-international-school.webp  Podar Education Network emblem, from the Shahnoorwadi school page
#       https://www.podareducation.org/school/chhatrapati-sambhaji-nagar-shahnoorwadi-cbse ->
#       https://www.podareducation.org/images/logo.png
# No official logo could be confirmed for Saraswati Bhuvan Prashala, Holy Cross English High School,
# MGM Clover Dale School or The Jain International School (Beed Bypass): they keep a generated
# monogram crest (<slug>.svg), not their own logo.
SCHOOLS = [
    # slug, name, area, board, primary colour (card accent / crest), logo file
    {"slug": "saraswati-bhuvan-prashala", "name": "Saraswati Bhuvan Prashala", "area": "Aurangpura",
     "board": "State Board", "primary_color": "#7B1E2B"},
    {"slug": "holy-cross-english-high-school", "name": "Holy Cross English High School", "area": "Cantonment",
     "board": "State Board", "primary_color": "#1F3A68"},
    {"slug": "kendriya-vidyalaya-aurangabad-cantt", "name": "Kendriya Vidyalaya, Aurangabad Cantt",
     "area": "Padegaon", "board": "CBSE", "primary_color": "#1E5AA8"},
    {"slug": "nath-valley-school", "name": "Nath Valley School", "area": "Paithan Road",
     "board": "CBSE", "primary_color": "#1F6B4A"},
    {"slug": "mgm-clover-dale-school", "name": "MGM Clover Dale School", "area": "CIDCO N-6",
     "board": "CBSE", "primary_color": "#0F6E74"},
    {"slug": "stepping-stones-high-school", "name": "Stepping Stones High School", "area": "Jalgaon Road",
     "board": "CBSE", "primary_color": "#B4532A"},
    {"slug": "deogiri-global-academy", "name": "Deogiri Global Academy", "area": "Padampura",
     "board": "CBSE", "primary_color": "#5B2C83"},
    {"slug": "jain-international-school", "name": "The Jain International School", "area": "Beed Bypass",
     "board": "CBSE", "primary_color": "#C2410C"},
    {"slug": "riverdale-high-school", "name": "Riverdale High School", "area": "Satara, Beed Bypass",
     "board": "CBSE", "primary_color": "#334155"},
    {"slug": "podar-international-school", "name": "Podar International School", "area": "Shahnoorwadi",
     "board": "CBSE & ICSE", "primary_color": "#A11D33"},
]
# Schools whose real logo is installed, and its file extension; the rest use <slug>.svg crests.
SCHOOL_LOGO_EXT = {
    "kendriya-vidyalaya-aurangabad-cantt": "svg",
    "nath-valley-school": "webp",
    "stepping-stones-high-school": "webp",
    "deogiri-global-academy": "webp",
    "riverdale-high-school": "webp",
    "podar-international-school": "webp",
}
for _i, _s in enumerate(SCHOOLS):
    _s["display_order"] = _i + 1
    _s["logo"] = f"/images/schools/{_s['slug']}.{SCHOOL_LOGO_EXT.get(_s['slug'], 'svg')}"

# key: (category, item name, base price, existing product image, specifications, tags)
SCHOOL_ITEMS = {
    "shirt-half": ("school-shirts", "Half Sleeve Shirt", 399, "school-shirt-white-half-sleeve",
                   {"Fabric": "Poly-cotton, easy iron", "Sizes": SCHOOL_SIZES}, ["shirt"]),
    "shirt-full": ("school-shirts", "Full Sleeve Shirt", 459, "school-shirt-white-full-sleeve",
                   {"Fabric": "Poly-cotton, easy iron", "Sizes": SCHOOL_SIZES}, ["shirt"]),
    "trousers": ("school-bottoms", "Trousers", 529, "school-trousers-grey",
                 {"Fabric": "Poly-viscose", "Waist": "Adjustable", "Sizes": SCHOOL_SIZES}, ["trousers"]),
    "skirt": ("school-bottoms", "Pleated Skirt", 489, "school-skirt-navy-pleated",
              {"Fabric": "Poly-viscose", "Waist": "Adjustable", "Sizes": SCHOOL_SIZES}, ["skirt"]),
    "pinafore": ("school-bottoms", "Pinafore", 579, "school-pinafore-navy",
                 {"Fabric": "Poly-viscose", "Sizes": SCHOOL_SIZES}, ["pinafore"]),
    "tie": ("school-accessories", "Tie", 149, "school-tie-belt-set",
            {"Tie": "Elastic ready-knot", "Sizes": "Junior, Senior"}, ["tie", "accessories"]),
    "belt": ("school-accessories", "Belt", 179, "school-tie-belt-set",
             {"Buckle": "Metal", "Sizes": "Small, Medium, Large"}, ["belt", "accessories"]),
    "sports-tshirt": ("school-sportswear", "Sports T-Shirt", 349, "school-sports-tshirt",
                      {"Fabric": "Quick-dry polyester", "Sizes": SCHOOL_SIZES}, ["sports", "pe"]),
    "track-pants": ("school-sportswear", "Track Pants", 529, "school-track-pants-navy",
                    {"Fabric": "Polyester knit", "Waist": "Elastic with drawcord", "Sizes": SCHOOL_SIZES},
                    ["sports", "track pants"]),
    "sweater": ("school-accessories", "V-Neck Sweater", 799, "school-v-neck-sweater-navy",
                {"Fabric": "Acrylic wool blend", "Sizes": SCHOOL_SIZES}, ["winter", "sweater"]),
}

# Which items each school's page lists, and a small price step per school.
_SCHOOL_KITS = {
    "saraswati-bhuvan-prashala": (0, ["shirt-half", "trousers", "skirt", "tie", "belt"]),
    "holy-cross-english-high-school": (20, ["shirt-half", "trousers", "pinafore", "tie", "belt", "sweater"]),
    "kendriya-vidyalaya-aurangabad-cantt": (-20, ["shirt-half", "trousers", "skirt", "tie", "belt", "sports-tshirt"]),
    "nath-valley-school": (60, ["shirt-full", "trousers", "skirt", "tie", "sweater", "track-pants"]),
    "mgm-clover-dale-school": (40, ["shirt-half", "trousers", "skirt", "sports-tshirt", "track-pants"]),
    "stepping-stones-high-school": (30, ["shirt-half", "trousers", "pinafore", "tie", "sports-tshirt"]),
    "deogiri-global-academy": (10, ["shirt-half", "trousers", "skirt", "tie", "belt"]),
    "jain-international-school": (50, ["shirt-half", "trousers", "skirt", "sports-tshirt"]),
    "riverdale-high-school": (40, ["shirt-half", "trousers", "pinafore", "belt", "track-pants"]),
    "podar-international-school": (60, ["shirt-half", "trousers", "skirt", "tie", "sports-tshirt", "sweater"]),
}


def _school_products():
    names = {s["slug"]: s["name"] for s in SCHOOLS}
    items = []
    for n, (school, (step, kit)) in enumerate(_SCHOOL_KITS.items()):
        for k, key in enumerate(kit):
            category, item, base, image, specs, tags = SCHOOL_ITEMS[key]
            small = category == "school-accessories" and base < 300
            price = base + (step // 20 * 10 if small else step)
            name = names[school]
            items.append({
                "slug": f"{school}-{key}", "school": school, "category": category,
                "name": f"{name} – {item}", "price": price, "sale_price": None,
                "description": f"{item} for {name} students, in all sizes. Made to the school's "
                               f"uniform pattern; ask us at the Gulmandi store if the uniform has changed this year.",
                "specifications": dict(specs), "tags": ["uniform", "school", school] + tags,
                "quantity": 20 + (n * 7 + k * 11) % 41, "image": f"/images/products/{image}.webp",
            })
    return items


SCHOOL_PRODUCTS = _school_products()
