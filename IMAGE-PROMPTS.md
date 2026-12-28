# Plate prompts — Selene Labs

Nine images. Every one is dithered to a blue halftone by CSS, so **generate
monochrome**. Colour is thrown away and only fights the grade.

## Shared style block — append to every prompt

> Black and white photograph. Single hard light source raking from one side,
> deep crushed blacks, bright specular highlights. Documentary, not staged.
> Shallow depth of field. Heavy film grain. No text, no logos, no signage,
> no recognisable faces, no watermarks. High contrast.

## Rules

- **Chapter plates (01–05): 16:10 landscape.** Cover plates: 3:4 portrait.
- Save as **JPEG**, under ~400 KB each. Nine of these load on one page.
- Name them **exactly** as below and drop into `web/public/work/`,
  overwriting what's there. No code change needed.
- If a generation comes back colour, regenerate — don't desaturate in post.
  A desaturated colour photo greys out in the middle and the dither flattens.

---

## 01-studyos.jpg — Selene StudyOS · Education · 16:10

Overhead, tight on a worn wooden desk at night. A stack of dog-eared past
papers, handwritten revision notes in a ruled exercise book, a cheap biro, a
phone face-down. One lamp from the upper left; the far side of the desk falls
into black. Nothing tidied for the camera.

## 02-watersense.jpg — WaterSense AI · Water · 16:10

Extreme close-up of a weathered brass water meter on a galvanised pipe, dial
glass scratched and fogged. Hard side light picks out the casting texture and
the threads. Background: out-of-focus concrete falling to black.

## 03-agriculture.jpg — Agriculture Records · 16:10

A hanging spring scale loaded with a full sack of produce, shot from slightly
below against a bright overcast sky so the sack and chain read as near
silhouette with the hook rim-lit. Edge of a corrugated roof intrudes top right.

## 04-locbot.jpg — LocBot · Field vision · 16:10

Close on a weatherproof camera housing bolted to a steel pole, lens dead
centre and catching one hard specular glint. Dust and water spotting on the
glass. Low angle, open sky behind blown to white.

## 05-kanairoxo.jpg — KanairoXO · Consumer · 16:10

An outdoor night party in Nairobi, shot from inside the crowd. Strings of
bulbs and one harsh light source behind the dancers, so bodies and raised
arms read as near-silhouette with rim light on shoulders and hair. Motion
blur in the movement, the light source flaring. Warm, alive, crowded. Nobody's
face sharp enough to identify.

---

## Cover plates — 3:4 portrait, shown as a row of four

**This is where the Greek-African idea lives.** The chapter plates above are
literal about each product; these are not. Each is one carved object that is
Greek and African at once — not two things side by side, one object you can't
place. Shot like sculpture: single hard key, deep black, form running off the
edge of the frame.

## cover-1-aphrodite.jpg

A carved stone head, classical Greek proportions — straight nose, heavy lidded
eyes — but the hair rendered as tight sculpted rows in the manner of West
African wood carving, and a band of incised geometric pattern across the brow.
Three-quarter view, cropped at the jaw. Hard light from the left; the right
half of the face in near-total black.

## cover-2-helmet-mask.jpg

A full-face mask carved in pale marble rather than wood. The silhouette and
elongated proportions of a Bamana helmet mask, but the surface finished to the
polish of Greek statuary, with fluting down the cheeks like column reeding.
Frontal, lit hard from above so the eye sockets go black.

## cover-3-kouros.jpg  ← also the hero still (poster for the video)

A standing torso, the rigid frontal stance and clenched fists of an Archaic
Greek kouros, but the chest and shoulders carved with raised scarification
patterning and a wide beaded collar cut into the stone. Shot from low and
close, cropped above the hips and below the neck. Single hard key from the
right. Must read at enormous scale — it shows through the letters of SELENE
LABS, so the form needs to be bold and the contrast brutal.

## cover-4-snuff-container.jpg

A vessel: the shouldered profile and black-glaze surface of a Greek amphora,
but the body carved in relief with the stacked geometry of a Zulu snuff
container, and the handles rendered as carved figures. Raking light from one
side so the relief throws hard shadows.

---

# Hero video — `web/public/work/hero.mp4`

**Not a torso.** The first pass was a chest filling the frame, and under a
wordmark it read as anatomy rather than sculpture. A head or mask is the right
subject: it has a strong silhouette, it survives being cropped, and it is
unmistakably an *object* rather than a body.

The video fills the entire first screen with the name laid over it, so the
rules are: bold form, brutal contrast, and motion that comes only from the
camera or the light — never from a cut.

> Extreme close-up of a carved stone mask, three-quarter view, filling the
> frame. Classical Greek proportions — straight nose, heavy lidded eyes — with
> the hair rendered as tight sculpted rows in the manner of West African wood
> carving and a band of incised geometric pattern across the brow. Pale
> weathered stone, chipped along one edge.
>
> The camera pushes in very slowly over ten seconds. No pan, no shake, no cut.
> A single hard light rakes from the left, so the right half of the face stays
> in near-total black and the carved pattern throws moving shadows as the
> camera creeps forward.
>
> Black and white, very high contrast, crushed blacks, bright highlights.
> Nothing enters or leaves frame. No people, no text. Seamless loop.

**Alternative subject**, if the mask comes out stiff: a pair of hands carving
stone, lit the same way, cropped so the hands fill the frame and the tool
catches the key light. Same slow push, same grade.

**Export:** 10 s · silent · seamless loop · MP4 / H.264 · ~1920×1080 ·
**under 3 MB**. It autoplays on every visit and there's no streaming — this is
a static export. Monochrome, since the CSS tints it blue.

Drop it at `web/public/work/hero.mp4` and tell me — it needs one line in
`site.ts` (`heroVideo`) to switch on.

**Why a slow push rather than anything livelier:** you are watching this
through the counters of letterforms, so at any instant you see a few vertical
slivers of the frame. A pan turns those slivers into flicker. A push keeps
every sliver changing slowly and in the same direction, which reads as motion
instead of noise.

---

## If you'd rather not overwrite names

Rename freely and update `coverPlates` and the five `image` fields in
`web/src/content/site.ts`. The alt text in that file still describes the
museum objects — tell me when the new files land and I'll rewrite the alts
and drop the `plateCredit` line, which no longer applies.
