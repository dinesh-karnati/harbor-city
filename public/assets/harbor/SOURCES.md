# Harbor City visual asset provenance

Generated on 2026-12-22 for this original game. The textures and car mesh below are generated assets, not photographs or models copied from another game.

## Terms and use

Higgsfield-generated exports are governed by the [Higgsfield Terms of Use, sections 4.3–4.4 and 5.5](https://higgsfield.ai/terms-of-use-agreement), consulted 2026-12-22. Higgsfield says it does not claim ownership of input/output or limit commercial use of the output; it retains service/training rights as specified in the terms. Outputs need not be unique or legally copyrightable, and the user must assess third-party rights and make required AI disclosures. No Creative Commons, public-domain, exclusive copyright, or third-party model license is asserted. All Higgsfield assets listed are AI-generated. Original procedural game code is covered by the repository [MIT LICENSE](../../../LICENSE).

## File inventory

The four facade textures were cropped from one generated atlas. The ground textures were cropped from a different generated atlas. The individual files are not separate generation jobs. ImageMagick performed cropping/resizing/WebP compression; the GLB's embedded images were resized with ImageMagick and its original binary geometry repacked without altering the mesh.

| File | Generation tool and model | Higgsfield job ID | Prompt | Usage terms |
|---|---|---|---|---|
| sunset-environment.webp | Higgsfield MCP / Nano Banana 3 | 6ac014ac-09e6-4cfd-a2f1-6c5770b94259 | A | Higgsfield terms |
| facade-brick.webp | Higgsfield MCP / Nano Banana 3 (top-left atlas crop) | f18c542f-2f9d-4b18-ad61-7e8e3dcc7b29 | B | Higgsfield terms |
| facade-deco.webp | Higgsfield MCP / Nano Banana 3 (top-right atlas crop) | f18c542f-2f9d-4b18-ad61-7e8e3dcc7b29 | B | Higgsfield terms |
| facade-glass.webp | Higgsfield MCP / Nano Banana 3 (bottom-left atlas crop) | f18c542f-2f9d-4b18-ad61-7e8e3dcc7b29 | B | Higgsfield terms |
| facade-concrete.webp | Higgsfield MCP / Nano Banana 3 (bottom-right atlas crop) | f18c542f-2f9d-4b18-ad61-7e8e3dcc7b29 | B | Higgsfield terms |
| asphalt.webp | Higgsfield MCP / Nano Banana 3 (top-left atlas crop) | 347ae06b-b1dd-4321-8bec-4d617566f4af | C | Higgsfield terms |
| sidewalk.webp | Higgsfield MCP / Nano Banana 3 (top-right atlas crop) | 347ae06b-b1dd-4321-8bec-4d617566f4af | C | Higgsfield terms |
| grass.webp | Higgsfield MCP / Nano Banana 3 (bottom-left atlas crop) | 347ae06b-b1dd-4321-8bec-4d617566f4af | C | Higgsfield terms |
| sand.webp | Higgsfield MCP / Nano Banana 3 (bottom-right atlas crop) | 347ae06b-b1dd-4321-8bec-4d617566f4af | C | Higgsfield terms |
| hero-coupe.glb | Higgsfield MCP / Tripo Text to 3D; 2,888 triangles, compressed embedded PBR textures | 79206a6d-3bd3-4c0e-959b-b109e25fc4a9 | D | Higgsfield terms |
| ../../../docs/visual-validation/character-reference.webp | Higgsfield MCP / Nano Banana 3; reference only, not a 3D character asset | 8f265271-7aba-4885-8b72-678e70e114de | E | Higgsfield terms |

## Exact submitted prompts

**A — Sky**: Game environment image, wide 360 degree equirectangular sunset panorama, JUST SKY with no ground, no terrain, no city, no ocean, no silhouettes. Warm orange and peach bright golden hour at the horizon centered vertically, muted coral wispy cirrus clouds across upper half blending into dusty lavender then deep smoky blue zenith. Horizon extends perfectly straight across image, seamless left and right edges, texture for a spherical sky dome. Photoreal atmospheric light, cinematic, restrained and natural, no logos/text, no massive obvious baked sun disc.

**B — Facades**: Precisely four distinct square tileable architectural facade game albedo textures arranged in a clean EXACT square 2x2 grid with no gutters, no borders or captions. Each quadrant is a perfectly straight-on orthographic flat front facade, repeated uniform 3-by-3 or 4-by-4 window bays with some amber illuminated windows and others dark blue glass. Top left red brick converted warehouse with black window frames; top right warm beige Art Deco limestone with tall framed windows; bottom left modern steel blue curtainwall glass office; bottom right pale concrete contemporary apartment with subtle balconies. Realistic material texture, no perspective, no roof, no sky, no road, no ground, no shadows cast across tiles, no people. Equal quadrants each fully filled edge to edge, tileable textures.

**C — Ground**: Game surface texture atlas, exact 2x2 equal square quadrants, no margins, no borders, no labels. Orthographic straight top-down realistic seamless materials only: upper-left dark gray fine asphalt with subtle grain and worn surface (NO road markings); upper-right pale gray rectangular concrete paving sidewalk with realistic joints; lower-left short green lawn grass seen directly overhead with mixed green blades; lower-right warm golden fine beach sand. No perspective, no lights or shadows, no objects, realistic material maps, each quadrant filled evenly to every edge, suitable for tiling.

**D — Hero coupe**: Original modern metallic burnt-orange sports coupe, realistic but low-poly game-ready textured automobile with clean aerodynamic profile, dark tinted glass, rear LED lights, black rubber tires and gunmetal rims, realistic full four wheels. Complete exterior only, no interior geometry, no floor plane, no stand, no text, no logos. Compact coupe approx 4.4m long and 1.9m wide. PBR textures, low triangle count, designed for real-time web rendering. Single isolated car, upright on level ground.

**E — Character concept**: Original game character concept sheet, clean stylized semi-realistic low-poly third person male city explorer wearing charcoal bomber jacket with orange collar trim, dark cargo pants, off-white sneakers, short dark hair. Show front, rear, left side full body in neutral standing A-pose on simple neutral gray studio background, consistent proportions and details. No existing game character or logos. Practical game-ready design reference, restrained realistic colors.

## Procedural assets and captures (not exported by Higgsfield)

| Item | Tool / source | Job ID | Prompt / description | Terms |
|---|---|---|---|---|
| Main animated character | Three.js geometry in `src/player/player.js`, modeled in code based on the concept, no generated rig or GLB | None for model; E is reference only | Original dark jacket, cargo pants, short hair and sneakers, articulated existing animation | MIT repository code |
| Traffic vehicle models | Three.js shared beveled geometry in `src/cars/carModel.js` | None | Original low-poly traffic car bodies, cabin, wheels, lights | MIT repository code |
| Buildings, roofs, foliage, street lamps, sign posts, benches, bins, road paint, water, sun and light pools | Three.js procedural geometry/shaders and data texture in `src/world/city.js`, `src/world/sky.js` and `src/core/materials.js` | None | Original procedural models; facade/ground/sky images separately sourced above | MIT repository code |
| Street-name atlas | CanvasTexture generated from original names in `src/world/streetProps.js` and `src/world/city.js` | None | Fourteen original avenue/street names | MIT repository code |
| `../../../docs/visual-validation/before.jpg` and `../../../docs/visual-validation/after.jpg` | Cloud Chrome screenshots of the actual rendered game | None | Same original spawn camera view; rendered game, not a generated concept | Game code and depicted asset terms above |

The character concept is a generated image, but the player mesh is intentionally built and animated in code. No independent Higgsfield character rig is claimed. The sky photo-like image has diffuse sunset haze; the sun disk and seam blending are procedural.


## Precision vehicle upgrade

| File / asset | Tool and source | Higgsfield job ID | Prompt / changes | Usage terms |
|---|---|---|---|---|
| `precision-coupe.glb` | Blender 4.3.2, derived from [Car Concept, KhronosGroup/glTF-Sample-Assets](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/6927e3f720516e33929f0361d564a2c075f4b3d2/Models/CarConcept), credited to Unity Fan (original public-domain concept), Eric Chadwick for model/textures, Darmstadt Graphics Group GmbH (2024); Khronos Group source logos (2015, 2017) are excluded | None; **not Higgsfield** | Unbranded geometry derivative: original texture images, all source materials, logos/plate/emblem, posed source wheels and hidden mechanical detail removed; panel geometry reduced and joined by finish; rescaled/recentered; new original material palette and wheels | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), [source license](https://github.com/KhronosGroup/glTF-Sample-Assets/blob/6927e3f720516e33929f0361d564a2c075f4b3d2/Models/CarConcept/LICENSE.md); no Khronos trademarks included; no endorsement implied |
| Precision wheels, brakes, tread, plate, and material finishes | Original Three.js geometry / CanvasTexture in `src/cars/precisionCar.js` | None | Procedural 10-spoke alloys, tread, disc and caliper, copper clearcoat, original HC 104 plate, body-conforming rear LED strip/diffuser and twin exhaust trim | MIT repository code |

Source [GLB at pinned revision](https://github.com/KhronosGroup/glTF-Sample-Assets/blob/6927e3f720516e33929f0361d564a2c075f4b3d2/Models/CarConcept/GLB/CarConcept.glb) (SHA-256 `659c592e20aba7afa920db7d14ad767874741384c215ee1df23a5e1c5e1c411c`). Source size 10,267,996 bytes / 213,347 triangles; web derivative 829,312 bytes / 27,528 body triangles / 16 material primitives and zero embedded images. Derivative SHA-256 `fbbd52731c35d23e22cdbffc7751a8ccf8709f4632285ed319bff7d983ca61d9`. Reproduction script: `tools/prepare_concept_car.py`. The original Higgsfield `hero-coupe.glb` is retained for provenance and comparison, but is no longer loaded by the game. The new car geometry is an adapted licensed asset, not an AI-generated asset or a proprietary branded vehicle.

## Street-life upgrade: textured people, vehicles, and foliage

These assets are sourced from tevy's public CC0 model catalog (pinned v1, verified
against its SHA-256 catalog). They are **not** Higgsfield outputs; job ID and
generation prompt are not applicable. All are reproducible links to the exact
published low-detail asset, not copied from a commercial game. Their Basis/KTX2
textures and Meshopt meshes are already compressed for browser delivery.

| File (under `street-life/`) | Source/model, pinned file | Tool / modification | Higgsfield job ID / prompt | License |
|---|---|---|---|---|
| hero-walker.glb | [Casual Walker LOD1](https://tevy.dev/models/casual-walker/v1/lod1.glb) | tevy; runtime navy, coral and mint streetwear material treatment, idle/walk crossfade | None; existing public model, not generated | CC0 1.0 |
| hiker.glb | [Hiker LOD2](https://tevy.dev/models/hiker/v1/lod2.glb) | tevy; runtime sampled animation pose batches | None; existing public model | CC0 1.0 |
| dog-walker.glb | [Dog Walker LOD2](https://tevy.dev/models/dog-walker/v1/lod2.glb) | tevy; runtime sampled animation pose batches | None; existing public model | CC0 1.0 |
| road-worker.glb | [Road Worker LOD2](https://tevy.dev/models/road-worker/v1/lod2.glb) | tevy; runtime sampled animation pose batches | None; existing public model | CC0 1.0 |
| family-sedan.glb | [Family Sedan LOD2](https://tevy.dev/models/family-sedan/v1/lod2.glb) | tevy; normalized footprint, runtime paint variation | None; existing public model | CC0 1.0 |
| hatchback.glb | [Hatchback LOD2](https://tevy.dev/models/hatchback/v1/lod2.glb) | tevy; normalized footprint, runtime paint variation | None; existing public model | CC0 1.0 |
| suv.glb | [SUV LOD2](https://tevy.dev/models/suv/v1/lod2.glb) | tevy; normalized footprint, runtime paint variation | None; existing public model | CC0 1.0 |
| classic-coupe.glb | [Classic Coupe LOD2](https://tevy.dev/models/classic-coupe/v1/lod2.glb) | tevy; normalized footprint, runtime paint variation | None; existing public model | CC0 1.0 |
| plane-tree.glb | [Plane Tree LOD2](https://tevy.dev/models/plane-tree/v1/lod2.glb) | tevy; instanced detailed near-field foliage | None; existing public model | CC0 1.0 |
| Storefront awnings, original shop-name atlas, rooftop details, gutters, access covers and drain grates | `src/world/urbanDetail.js` | Original Three.js / CanvasTexture | None; procedural, not generated | MIT repository code |

[CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/) ·
[tevy model catalog](https://tevy.dev/models.json). Decoder files in
`public/vendor/basis/` are distributed with Three.js (see bundled MIT notice;
Basis Universal by Binomial LLC / Google under Apache-2.0 terms). The earlier
Higgsfield character concept and procedural player are retained for historical
provenance and emergency loading fallback; the visible player now uses a
skinned CC0 humanoid. The hero coupe still uses the credited Khronos derivative.

Pinned binary checksums (SHA-256):

- `classic-coupe.glb`: `db3937ce5b6c046313634fd47d12d6efa7f525dcd7bbea05b9c4593a88ce589d` (109,220 bytes)
- `dog-walker.glb`: `c150adc9c8d1add29795c8f27d5df67e188cf36e90f7c2631e40d850bf0fd82b` (244,032 bytes)
- `family-sedan.glb`: `5bc150a22f9363ab1551c773282bd5da286cad2534304e2b24f12fbbca1e9d38` (122,748 bytes)
- `hatchback.glb`: `a313acc6600f7b0085875695ee477c39bbf8fa78c9c2d5127759a5ffc3252600` (77,432 bytes)
- `hero-walker.glb`: `ed578eebe688843f684391719158a08bf454665fd63f16df6b4745a57cffda9f` (671,280 bytes)
- `hiker.glb`: `faafc8e6a6bb577cf2f945334ce9b8e863d31eac44841fbf046f5ae7e3f33406` (251,732 bytes)
- `plane-tree.glb`: `76001c5667fb27e2e3da3d9b512ab33a2108dd67bb98231ec69f55f069158da2` (563,224 bytes)
- `road-worker.glb`: `6da3901a1d681887465874c153d32b5c01b0107bf9b5fb88ea61977c87e5d3ab` (253,596 bytes)
- `suv.glb`: `58e1dd78021bd9d10c21980ae447b686d8a79cf9b01a0735bac79a8354b395e4` (73,424 bytes)

### Afterglow arcade district

- `src/world/arcadeDistrict.js`: original CanvasTexture storefront murals, brand lettering, interior illustrations, and shared Three.js trim geometry; no third-party or generated image assets. MIT repository code.
- `src/player/player.js`: original navy/coral streetwear material treatment applied to the credited CC0 Casual Walker; existing model, rig and textures retained. No Higgsfield job or third-party character likeness.

### Afterglow graphics: scanned materials and HDR reflections

All seven files are freely licensed [Poly Haven CC0 assets](https://polyhaven.com/license), not Higgsfield generations. No generation prompts or job IDs apply. The six maps were resized/compressed as WebP (1024px color, 512px normal and roughness); the Radiance HDR was linearly downsampled to 512×256 using `tools/downsample-hdr.mjs` without clipping radiance. HDR is used as environment reflections only, not a second visible sky or sun.

| File under `afterglow/` | Original source / author | Processing tool | Higgsfield prompt / job ID | License |
|---|---|---|---|---|
| road-color.webp | [asphalt_02 (Rob Tuytel)](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/asphalt_02/asphalt_02_diff_1k.jpg) | Pillow resize and WebP encoding | None; existing CC0 source | CC0 1.0 |
| road-normal.webp | [asphalt_02 (Rob Tuytel)](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/asphalt_02/asphalt_02_nor_gl_1k.jpg) | Pillow resize and WebP encoding | None; existing CC0 source | CC0 1.0 |
| road-roughness.webp | [asphalt_02 (Rob Tuytel)](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/asphalt_02/asphalt_02_rough_1k.jpg) | Pillow resize and WebP encoding | None; existing CC0 source | CC0 1.0 |
| pavement-color.webp | [concrete_pavement (Charlotte Baglioni)](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/concrete_pavement/concrete_pavement_diff_1k.jpg) | Pillow resize and WebP encoding | None; existing CC0 source | CC0 1.0 |
| pavement-normal.webp | [concrete_pavement (Charlotte Baglioni)](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/concrete_pavement/concrete_pavement_nor_gl_1k.jpg) | Pillow resize and WebP encoding | None; existing CC0 source | CC0 1.0 |
| pavement-roughness.webp | [concrete_pavement (Charlotte Baglioni)](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/concrete_pavement/concrete_pavement_rough_1k.jpg) | Pillow resize and WebP encoding | None; existing CC0 source | CC0 1.0 |
| sunset-reflections.hdr | [sunset_jhbcentral (Dimitrios Savva (photography), Greg Zaal (processing))](https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/sunset_jhbcentral_1k.hdr) | Node.js / Three.js HDRLoader, linear downsample | None; existing CC0 source | CC0 1.0 |

Pinned SHA-256 of committed derivatives:

- `road-color.webp`: `0019c8afc679ea4552f6f51a8b4c8cb32e33ad1a2a8d296e29386875bb79a2b8` (346,812 bytes).
- `road-normal.webp`: `a0fc3a721f0ab2ffa87debee0ef51cfd57e5ed98bcaeffcd0d594a8623a6742d` (60,466 bytes).
- `road-roughness.webp`: `5bbbbf2c87a2160595b6f57d3fdc3059a020a6c4998f5db14ed592b3507200c1` (50,890 bytes).
- `pavement-color.webp`: `af12a7c03e947aa774b25f82bf4f820b0f9ac055a4cf190ee8b37c53539cc167` (206,478 bytes).
- `pavement-normal.webp`: `3224eb09c28add55a800572c04d58c6de10ec0eef8c613184b912e3de4c590fa` (45,130 bytes).
- `pavement-roughness.webp`: `6e254b43b9b645720634003cae98f13552e8ab347852c47037079c2f4a2e9719` (1,426 bytes).
- `sunset-reflections.hdr`: `b3eaacced52027e23470dfc4973451b6da09d628e2770026314fe005fe35cc09` (409,665 bytes).

The UI was independently authored in CSS/DOM and the color grade in GLSL/Three.js. The user-provided Behance page was a visual reference only; no graphics, typography assets, characters, or game imagery from that project were copied.
### Afterglow playable cast (Kai and Rin)

The actual 3D meshes, clothing, facial textures and rigs are pixiv Inc.'s VRoid
Project sample models **AvatarSample_C** and **AvatarSample_B**, respectively.
They are free for commercial/non-commercial use, editing and free redistribution
under the [VRoid sample-model terms](https://vroid.pixiv.help/hc/en-us/articles/4402394424089).
They are **not CC0 or MIT**, and their copyright remains with pixiv. Do not
re-license or sell the standalone data or imply pixiv endorsement. These
derivatives are provided as no-cost game content. Design reference only:
the user-supplied Behance project shows Valorant promotional artwork; none of
that artwork or its characters is bundled.

| Output | Source (pinned mirror) | Changes |
|---|---|---|
| `hero-kai.glb` | [AvatarSample_C](https://github.com/madjin/vrm-samples/blob/e16eb187100149a315ad92c3c9968f1d5baa6c7d/vroid/stable/AvatarSample_C.vrm) / [official model](https://hub.vroid.com/en/characters/1248981995540129234/models/8640547963669442173) | Retargeted animation, merged same-material primitives, compressed textures, retained blink shape, lit clothing |
| `hero-rin.glb` | [AvatarSample_B](https://github.com/madjin/vrm-samples/blob/e16eb187100149a315ad92c3c9968f1d5baa6c7d/vroid/stable/AvatarSample_B.vrm) / [official model](https://hub.vroid.com/en/characters/7939147878897061040/models/2292219474373673889) | Same preparation |

Both animations are retargeted from the previously credited tevy Casual Walker CC0 idle/walk clips (no Mixamo or protected-game animation). Reproducible conversion scripts: `tools/retarget_avatar.mjs` and `tools/compact_avatar.py`. The character names are game aliases; the assets are not exclusive originals.

Pinned input SHA-256: AvatarSample_C `395d5b04696e888f07bc856ae01bf72a974b7e773132c7443dc59d1688045b8a`; AvatarSample_B `4a271bd3b5a3d19e054fd113ee154635b72e7141f4a8ccbcdba3c7f9cea6ee8d`.

Outputs SHA-256: hero-kai `5a400f48341d124eacbf9d00af7410f844000c2e77819f942a1434d4246c2f6a` (1,584,592 bytes); hero-rin `0343bde35f4195e6bbfc733ff52a11d25c20aafdf2ed1be42f952328448f3af8` (1,877,080 bytes).

### Skyline circuit and After Dark Market

The new market's stepped platform, ten named stalls, hand-authored sign atlas,
merchandise, seating, festoon strings, fictional power effects and new layered
New Jersey waterfront skyline are original code-built visual assets, MIT.
The market shares the already credited CC0 street-life rigs, and adds:

- `street-life/market-walker.glb`: tevy [Casual Walker LOD2](https://tevy.dev/models/casual-walker/v1/lod2.glb), CC0 1.0, 250,212 bytes, SHA-256 `9ae23cac191eb57ca75750b9af94afb0c909ab257b6868843a4de6cf16004734`.
- `street-life/market-food-cart.glb`: tevy [Street Food Stall Cart LOD1](https://tevy.dev/models/street-food-stall-cart/v1/lod1.glb), CC0 1.0, 222,712 bytes, SHA-256 `00ac93ba8c4d981e6393d019ed607af990f80e18428fa811d28243fc855ea0d9`.

The assets were downloaded from the exact versioned publisher paths and
checked against the publisher's [catalog](https://tevy.dev/models.json).
No commercial game models, music or third-party superhero likenesses are used.

Sentinel support robots and the revised fictional energy-prop housings are
original procedural geometry, MIT; no commercial superhero suits or
real-world branded firearms are modeled.

### Architectural and camera fidelity pass

The detailed facade surfaces, window shading, four architectural families, dash
feedback and energy trail meshes are original Harbor City procedural code, MIT.
The user supplied Cinderglass (https://cinderglass-omega.vercel.app/) as a visual
and gameplay reference. Its publicly served implementation was studied at a
high level for detail budgeting, inset architecture and responsive camera
principles; no reference source code, artwork, models, textures or music has
been copied or bundled. Existing licensed sky and asphalt/sidewalk materials
remain as credited above.

### Meridian Sentinel armor components

**AEGIS by Mnilax:** [original repository](https://github.com/Mnilax/aegis) · [creator](https://x.com/mnilax).
Source: `models/glb/titan.glb`, revision `25d61f1164977eeb1739b3f65f5efcb68875e3c7`, under the [AEGIS Attribution License 1.0](AEGIS-LICENSE.txt).
Harbor City uses a modified subset of the generic articulated armor panels. The original head, faceplate and chest core are excluded; colors, helmet, chest lights, assembly, posing, animation and companion batches are modified or newly authored for the Meridian Sentinel. No sound assets are imported, nor is the AEGIS name used as Harbor City's own branding.

### Roadmap fidelity pass (2026-12-29)

- `src/world/streetFidelity.js` and `src/world/streetFidelityPlan.js`: original deterministic CanvasTexture road-arrow, tire-wear and repair decals, four illustrated storefront window materials and placement. No third-party images or generated external assets; MIT repository code. Canvas maps are generated at runtime, so there are no new downloadable asset binaries.
- `src/world/city.js` and `src/world/urbanDetail.js`: original corrected lane approach markings and visual-only detail batching, MIT.
- `src/core/materials.js`, `src/world/sky.js`, `src/cars/precisionCar.js`: original shader/material refinements and body-conforming lamp/grille meshes. Existing precision coupe, sky and CC0 scanned images retain their previously listed licenses.
- `src/player/characters.js`: runtime material tuning only (existing VRoid derivatives and attribution unchanged; no original new rig is claimed).
