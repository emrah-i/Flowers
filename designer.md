# The bouquet designer

This is the guide to `/design`, where customers build their own bouquet. It covers every choice they can make, how to turn choices on and off, and how to add new ones. Choices marked “new” were added in December 2026.

## Turn a choice on or off

Everything is controlled in one file: [`src/content/availability.json`](src/content/availability.json). Each choice is `true` (customers can pick it) or `false` (it’s hidden).

1. Open the file and find the choice. The tables below give its name in the file.
2. Change `true` to `false`, or back. Don’t add quotes, and leave the commas alone.
3. Publish the site the usual way: commit, push, and run `npm run deploy`. The change shows once the new version is live.

For example, to stop offering newspaper print, find `papers`, then `"newsprint": true`, and make it `false`. To stop offering only red tulips, find `flowerColors`, then `tulip`, then `red`.

Good to know:

- **Each supply is listed once, for every design.** Turn off red roses, and they’re off in every bouquet, box, vase and basket. The same goes for papers, colors and ribbons. Only sizes are set for each type.
- **It checks itself.** A misspelled or missing choice stops the build and tells you what to fix, so a typo can’t reach the site.
- **Most groups need at least one `true`.** Greenery, fillers, frills, patterns, extras and writing can be turned off completely, and then their part of the page disappears.
- **A few choices must stay.** Keep `pointed` or `smooth` on in `wrapShapes`, `smooth` or `velvet` in `boxFinishes`, and `clear` in `vaseFinishes`. The others don’t fit every bouquet.
- **Old links still open.** If a saved design uses something you turned off, the designer picks the closest choice and tells the customer what changed.
- **Ready-made looks and star signs hide themselves** while anything in them is off.
- **The home page isn’t controlled by this file.** Its bouquets and pictures are in `src/content/bouquets.json` and `src/content/photos.json`. If you stop offering baskets, for example, take the basket off there too.

## How it works for a customer

| Step | What they choose |
|---|---|
| Type | What they’re making, and its size |
| Flowers | A ready-made look, a star sign, or up to four flowers and colors, with a stem count for each |
| Greens | Greenery and small filler flowers |
| Wrap, Box, Basket, Vase or Ribbon | How it’s presented. The name follows the type |
| Details | Extras, a card, letters, a printed ribbon, and gifts |
| Request | The full list, a link, a picture to save, and the request form |

Nothing is ordered or paid for here. You get the list of stems and choices, a link that opens the same design, and an example photo if they add one. Then you confirm the details and the price.

## Types

In the file: `types`. Sizes are in `sizes`, under the type.

| On the page | In the file | What it is | Sizes, in rose-size flowers |
|---|---|---|---|
| Wrapped Bouquet | `wrapped` | Hand-tied and wrapped in paper, ready to give. | Small 6, Medium 12, Large 24, Extra large 36 |
| Grand Dome | `grand` | A big, tight dome in pleated paper, often called a ramo buchón. | 25, 50, 75, 100, 150, 200 |
| Single Stem (new) | `single` | One perfect flower, or just a few, in a slim wrap. | One 1, Three 3, Five 5 |
| Flower Box | `box` | Set close together in a box, a wooden trough, or a flower bag. | Small 12, Medium 20, Large 36 |
| Flower Basket | `basket` | Spilling over the rim of a woven basket, with or without a handle. | Small 12, Medium 24, Large 45, Extra large 75 |
| Vase Arrangement (new) | `vase` | Arranged in water, ready to set on the table. | Small 10, Medium 18, Large 30, Extra large 45 |
| Round Bridal | `round` | The classic: a smooth, even dome to carry in two hands. | Small 18, Classic 26, Full 36 |
| Garden Bridal | `garden` | Looser and wider, with greenery reaching past the flowers. | Small 16, Classic 24, Full 34 |
| Cascade | `cascade` | A full top that trails down to a point, for a formal dress. | Small 24, Classic 34, Full 46 |
| Arm Bouquet | `arm` | Long stems, tied once and rested along the arm. | Slim 7, Classic 12, Full 18 |
| Posy | `posy` | Small and light, for bridesmaids, flower girls, or the toss. | Mini 7, Classic 11, Full 16 |
| Boutonniere | `boutonniere` | One or two blooms pinned to a lapel. | Small 1, Classic 2, Full 3 |
| Wrist Corsage | `corsage` | A few small blooms on a ribbon band. | Small 3, Classic 5, Full 7 |

The cascade is pictured standing on its own stems. It doesn’t come with a stand.

Bigger flowers need fewer stems, so a small bouquet of hydrangeas has fewer than one of roses. In `sizes`, a size is written in lowercase with a dash, such as `extra-large`.

## Wrapping

These show for wrapped bouquets, grand domes and single stems.

### How it’s wrapped

In the file: `wrapShapes`.

| On the page | In the file | What it is |
|---|---|---|
| Pointed | `pointed` | Layered square sheets with their corners up, like petals. |
| Round | `smooth` | One unbroken, rolled edge all the way around. |
| Layered fan (new) | `fan` | Tall sheets open behind and beside the flowers, with low ones crossed in front. |
| Cone (new) | `cone` | One sheet rolled to a point. It’s only offered for single stems and small bouquets, up to 15 stems. |
| Pleated (new) | `pleated` | Folded back and forth like a paper fan, all the way around. |
| Ruffled (new) | `ruffled` | Three soft, wavy layers. |

A single stem can be pointed, round or a cone. The picture shows a cone standing on its tip. It doesn’t come with a stand.

### Paper

In the file: `papers`.

| On the page | In the file | What it is |
|---|---|---|
| Matte paper | `matte` | Plain matte paper in any color. |
| Gold-edged paper | `gilded` | Matte paper with a thin gold edge. |
| Ribbon-edged paper | `edged` | Matte paper with an edge in the ribbon’s color. |
| Kraft paper | `kraft` | Natural brown paper. |
| Tissue | `tissue` | Thin, soft and slightly see-through. |
| Clear film | `film` | Clear cellophane. |
| Mesh | `mesh` | A light, open net. |
| Woven tweed | `tweed` | Woven check, like a wool jacket. |
| Two-tone paper (new) | `two-tone` | One color outside and another inside, which shows at every fold. |
| Frosted paper (new) | `frosted` | Cloudy, half see-through paper. |
| Pearl paper (new) | `pearl` | A soft shimmer. |
| Polka dot (new) | `dots` | White dots, or dark dots on pale paper. |
| Newspaper print (new) | `newsprint` | Printed like an old newspaper. |
| Burlap (new) | `burlap` | Coarse natural cloth. |
| Lace (new) | `lace` | Lace over the inner layer. |
| No paper | `none` | Only the stems and a ribbon. |

Kraft, film, newspaper print and burlap come in one color. The rest come in every color in `paperColors`.

### Inner layer and soft edge

The inner layer uses the same `paperColors` as the outside, and so does tissue in a basket. The soft edge is in `frills`, and single stems don’t have one.

| On the page | In the file | What it is |
|---|---|---|
| Tissue frill (new) | `tissue` | A crinkled ring of tissue between the flowers and the paper. |
| Tulle ruffle (new) | `tulle` | A gathered ruffle of soft net that rises above the paper. |

## Boxes and bags

These show for a flower box. In the file: `boxShapes`, `boxFinishes` and `boxColors`.

| On the page | In the file | What it is |
|---|---|---|
| Round | `round` | A hatbox. |
| Square | `square` | A square box with soft corners. |
| Heart | `heart` | A heart-shaped box. |
| Long and low (new) | `long` | A low, narrow box for the middle of a table. In wood, it’s a flower trough. |
| Flower bag (new) | `bag` | A stiff bag with two handles over the flowers. |

| On the page | In the file | What it is |
|---|---|---|
| Smooth | `smooth` | Plain card, in any box color. |
| Velvet (new) | `velvet` | Covered in velvet, in any box color. |
| Natural wood (new) | `wood` | Natural planks. Square and long boxes only, so it has no color to pick. |

## Vases

These show for a vase arrangement. In the file: `vaseShapes` and `vaseFinishes`.

| On the page | In the file | What it is |
|---|---|---|
| Cylinder (new) | `cylinder` | A tall, straight vase. |
| Flared (new) | `flared` | Narrow in the middle and open at the top, the everyday bouquet vase. |
| Cube (new) | `cube` | Low and square, lined with a green leaf when it’s glass. |
| Mason jar (new) | `jar` | A jar with ribbon at its neck. Clear glass only. |
| Footed bowl (new) | `bowl` | A wide bowl on a short foot, often called a compote. |

| On the page | In the file | What it is |
|---|---|---|
| Clear glass (new) | `clear` | The stems and water show. |
| White ceramic (new) | `white` | Glossy white. |
| Black ceramic (new) | `black` | Glossy black. |
| Gold (new) | `gold` | Brushed gold. |

## Baskets

These show for a flower basket.

| In the file | Choices |
|---|---|
| `basketShapes` | Round, Oval, Rectangle, Tall and round (`tall`) |
| `basketWeaves` | Willow, Braided seagrass (`braided`), Split wood (`splint`) |
| `basketHandles` | Tall handle (`tall`), Side handles (`side`), No handle (`none`) |
| `basketColors` | Natural, Honey, Brown, Dark brown (`dark`), Whitewash, White, Gray, Black, Soft pink (`pink`), Lavender, Powder blue (`blue`), Sage |
| `basketLinings` | Tissue around the rim (`tissue`) |
| `bowSpots` | Around the basket (`front`), On the handle (`handle`). Only a tall handle can carry the ribbon |

## Ribbon

In the file: `ribbons`.

| On the page | In the file | What it is |
|---|---|---|
| Satin | `satin` | Smooth and shiny. |
| Velvet | `velvet` | Soft, with a deep color. |
| Sheer organza | `organza` | Sheer, with a light shine. |
| Grosgrain | `grosgrain` | Matte, with fine ribs. |
| Twine | `twine` | Natural cord. |
| Frayed chiffon (new) | `chiffon` | Soft and sheer, with torn edges. |
| Lace (new) | `lace` | Patterned lace with a scalloped edge. |
| Burlap (new) | `burlap` | Coarse natural cloth. |
| Raffia (new) | `raffia` | Several thin strands of natural straw. |

Twine, burlap and raffia come in their natural color. The rest use `ribbonColors`. Twine and raffia have no width to pick.

| In the file | Choices |
|---|---|
| `ribbonSizes` | Slim, Classic, Wide, Extra wide (`grand`) |
| `ties` | Bow, Double bow (`double`, new), Long tails (`tails`), Simple wrap (`knot`) |

## Colors for paper, boxes and ribbon

`paperColors`, `boxColors` and `ribbonColors` each have the same 17 colors, so you can run out of navy ribbon and still offer navy paper:

White, Ivory, Champagne, Blush, Dusty rose (`rose`), Red, Merlot, Lavender, Powder blue (`blue`), Sage, Forest (`green`), Black, Gold, Coral, Hot pink (`fuchsia`), Purple, Navy.

## Flowers

In the file: `flowers` turns a whole flower on or off, and `flowerColors` turns off one color of it.

| On the page | In the file | Best months | Colors |
|---|---|---|---|
| Rose | `rose` | All year | Red, White, Cream, Blush, Pink, Hot pink (`fuchsia`), Peach, Coral, Orange, Yellow, Burgundy, Dusty mauve (`mauve`), Lavender, Purple, Blue, Painted navy (`navy`), Painted black (`black`), Painted green (`emerald`), Painted gold (`gold`) |
| Garden rose | `garden-rose` | All year | Blush, White, Cream, Pink, Peach, Coral, Yellow, Burgundy, Dusty mauve (`mauve`) |
| Peony | `peony` | April to June | Blush, White, Pink, Hot pink (`fuchsia`), Coral, Burgundy |
| Ranunculus | `ranunculus` | January to May | White, Cream, Blush, Pink, Hot pink (`fuchsia`), Peach, Coral, Orange, Yellow, Red, Burgundy |
| Tulip | `tulip` | January to May | White, Cream, Yellow, Orange, Coral, Red, Pink, Hot pink (`fuchsia`), Lavender, Purple, Burgundy |
| Spray rose | `spray-rose` | All year | White, Cream, Blush, Pink, Hot pink (`fuchsia`), Peach, Coral, Yellow, Red, Burgundy, Dusty mauve (`mauve`), Lavender |
| Lisianthus | `lisianthus` | All year | White, Cream, Blush, Pink, Peach, Lavender, Purple, Green |
| Hydrangea | `hydrangea` | All year | White, Blue, Pink, Lavender, Purple, Green |
| Carnation | `carnation` | All year | White, Cream, Blush, Pink, Hot pink (`fuchsia`), Peach, Red, Burgundy, Lavender, Purple, Green |
| Lily | `lily` | All year | White, Pink, Hot pink (`fuchsia`), Yellow, Orange, Burgundy |
| Orchid | `orchid` | All year | White, Blush, Hot pink (`fuchsia`), Lavender, Purple, Yellow, Green |
| Calla lily | `calla` | All year | White, Cream, Blush, Pink, Yellow, Orange, Burgundy, Purple |
| Dahlia | `dahlia` | July to October | White, Cream, Blush, Pink, Peach, Coral, Orange, Yellow, Red, Burgundy, Purple |
| Anemone | `anemone` | November to May | White, Blush, Pink, Hot pink (`fuchsia`), Red, Burgundy, Lavender, Purple, Blue |
| Gerbera daisy | `gerbera` | All year | White, Cream, Blush, Pink, Hot pink (`fuchsia`), Peach, Coral, Orange, Yellow, Red, Burgundy |
| Sunflower | `sunflower` | June to October | Yellow, Orange, Burgundy |

A flower with a season can always be picked. The page tells the customer when it’s at its best, and that you’ll suggest the closest match at other times. To stop offering it out of season, turn it off here.

| In the file | Choices |
|---|---|
| `greenery` | Eucalyptus, Ruscus, Olive, Fern, Dusty miller (`dusty-miller`) |
| `fillers` | Baby’s breath (`babys-breath`), Waxflower, Limonium, Astilbe |
| `patterns` | In groups (`grouped`), In rings (`rings`), Color fade (`fade`), Heart. Mixed (`mixed`) is always there |

## Extras, words and gifts

In the file: `extras`. Wedding pieces only offer pins and the rhinestone band, and single stems only a card, glitter and gifts.

| On the page | In the file | What it is |
|---|---|---|
| Message card | `card` | With up to 200 letters, in any language. |
| Crown | `crown` | On top of the flowers. |
| Butterflies | `butterflies` | One to twelve, in gold or silver. |
| Pearl pins | `pearls` | One in the middle of each flower. |
| Rhinestone pins | `gems` | One in the middle of each flower. |
| Glitter | `glitter` | On every flower, half of them, or a few. |
| Word topper | `topper` | Words on a pick. See below. |
| Fairy lights | `lights` | Small lights between the flowers. |
| Rhinestone band | `trim` | Around the wrap, box, basket or vase. |
| Box of chocolates | `chocolates` | Shown beside the flowers. |
| Gold-foil chocolates | `foils` | Tucked in between the flowers. |
| Teddy bear | `teddy` | A gift. Not in the picture. |
| Balloon | `balloon` | A gift. Not in the picture. |
| Scented candle | `candle` | A gift. Not in the picture. |
| Chocolate-covered strawberries (new) | `strawberries` | A gift. Not in the picture. |
| Glass vase to keep (new) | `spare-vase` | A gift. Not in the picture. It isn’t offered with a vase arrangement. |

| In the file | Choices |
|---|---|
| `toppers` | Happy Birthday (`birthday`), I Love You (`love`), Happy Anniversary (`anniversary`), Congratulations (`congrats`), Marry Me (`marry`), Be My Valentine (`valentine`, new), Happy Mother’s Day (`mother`, new), Congrats Grad (`grad`, new), Thank You (`thanks`, new), Get Well Soon (`getwell`, new), Welcome Baby (`baby`, new) |
| `metals` | Gold, Silver, for the crown, butterflies, topper and printed words |
| `writing` | Letters in baby’s breath (`letters`), and words printed on a ribbon (`banner`) |

Letters fit on a grand dome, a box or a basket. A printed ribbon fits on a box, a basket, and paper bouquets of 12 or more.

## Where the choices came from

I compared the shops in your `SE-Floral` reference folder with florists, wrapping suppliers and gift shops online, and kept what came up again and again. No shop publishes real sales numbers, so “popular” here means “offered by many”, not “proven best seller”.

- **Wrapping:** layered Korean-style paper is the most common look, in matte, two-tone and frosted finishes ([Singapore Florist](https://www.singaporeflorist.com.sg/blogs/news/how-to-wrap-a-bouquet), [Saigon Flowers](https://www.saigonflowers.com/blogs/flower-bouquets/korean-style-flower-bouquets), [Euroflorist](https://www.euroflorist.nl/en/lifestyle/boeket-inpakken)). The fan, cone, pleated and ruffled folds, newspaper print and burlap come from your reference folder.
- **Boxes and bags:** round, square, heart and long boxes, with velvet as the usual upgrade ([Venus et Fleur](https://www.venusetfleur.com/collections/classic), [The Million Roses](https://themillionroses.com/pages/flower-box)), and wood ([FiftyFlowers](https://fiftyflowers.com/products/wooden-square-flower-box)).
- **Vases:** cylinder, cube, flared, mason jar and footed bowl are on nearly every list ([ProFlowers](https://proflowers.com/blog/vase-shapes), [LoveToKnow](https://www.lovetoknow.com/home/design-decor/vase-shapes), [WeddingWire](https://weddingwire.com/wedding-ideas/13-popular-wedding-centerpiece-vessels)).
- **Ribbon:** satin first, then lace, burlap, chiffon and velvet ([Blooms by the Box](https://bloomsbythebox.com/floral-ribbon), [Easy Florist Supplies](https://easyfloristsupplies.co.uk/blog/how-to-choose-the-right-ribbon-for-your-floral-bouquets)).
- **Gifts:** chocolates, candles, soft toys, balloons and a vase ([Thursd](https://thursd.com/posts/seven-deadly-sins-5-florist-add-ons), [ABC Flora](https://abcflora.com/blogs/flower-blog/best-flower-delivery-add-ons)).

Left out on purpose: funeral wreaths and sprays, long-stem rose boxes and money bouquets, which you decided against, and dried flowers, preserved flowers and plants, which are different products.

## Add a new choice

A new choice needs a drawing, so it takes a little code. In short:

1. Add it to its list in `src/shared/design.ts`. Never rename or reuse an `id`, because saved links use them.
2. Draw it in `src/designer/scene`: `bouquet.ts` for papers and ribbons, `wrap.ts` for folds, vases and boxes, `engine.ts` for printed or woven patterns.
3. Add it to `src/content/availability.json`. The build tells you if you forget.
4. Make its small picture: `node scripts/designer/thumbnails.mjs paper-`, with the start of its name.
5. Describe it in this file. A test checks that every choice is listed here.
6. Run `npm run test:all`, then look at it from the front, back, sides and above.

To remove a choice, turn it off instead of deleting it. That keeps old links working.

The README has a short section on how the pictures are made.
