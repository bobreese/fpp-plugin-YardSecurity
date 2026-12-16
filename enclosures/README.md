# Sensor Enclosures

[← Back to README](../README.md)

3D-printable boxes for an HLK-LD2450 radar and its ESP32 board. Both use the same radar pocket, built to Hi-Link's
cover guidance so the box front doesn't reflect the radar back into itself (a common cause of a phantom target
right in front of the sensor).

| File | What it is |
|---|---|
| `xiao-ld2450-box-petg.stl` | Box for the Seeed XIAO ESP32C3 + LD2450, 56 x 56 x 30 mm, open at the back |
| `xiao-ld2450-lid.stl` | Its lid: a 61 x 61 mm cap that fits over the outside of the box |
| `xiao-ld2450-box-section.png` | Cross-section through the radar pocket |
| `xiao-ld2450-box-usb-wall.png` | The side wall with the USB-C opening, seen from outside |
| `esp32-poe-ld2450-box-petg.stl` | Box for the Olimex ESP32-POE + LD2450, 91.5 x 53 x 30 mm, open at the back |
| `esp32-poe-ld2450-lid.stl` | Its lid: a 2 mm plate with a lip that fits inside the box |
| `esp32-poe-ld2450-box-preview.png` | Preview of the ESP32-POE box |

## The radar pocket (both boxes)

| | Value | Why |
|---|---|---|
| Front wall in front of the radar | **3.9 mm**, solid | Half a wavelength at 24 GHz in PETG, so the wall passes the radar signal instead of reflecting it |
| Gap from the radar's face to the front wall | **6.2 mm** air | One of Hi-Link's recommended spacings (n x 6.2 mm) |
| Radar support | Two 1 mm ledges along its long edges | Holds the board at the gap without covering the antenna |
| Rest of the box | 1.5 mm walls | Only the panel in front of the radar is thickened |

A 1.5 mm front wall with the radar pressed against it, as in many generic boxes, is close to a quarter wavelength
in PLA or PETG: the worst case, reflecting the most signal back into the radar.

## Printing

- **PETG** (plain, not carbon-fibre, metallic or glitter filament). For PLA or ABS the ideal front is about
  3.7-3.9 mm; the 3.9 mm panel is within tolerance for both.
- Print **front-down**, as the files are laid out. No supports needed.
- The front panel must be **solid**: 100% infill, or enough bottom layers to fill the 3.9 mm.

## Fitting

- Radar: antenna side down onto the ledges, nothing else in front of it. If it's loose, a dab of hot glue on its
  back edges; keep glue off the antenna side.
- XIAO: lay it flat on the floor of the box, USB-C end against the side wall, lined up with the 11 x 5 mm
  opening, so a USB-C plug reaches the socket from outside.
- XIAO's Wi-Fi antenna: on a side or the top wall, toward the house, not flat on the front.
- Keep the cable secured behind the radar so it can't move in the wind.
- Mount the box the same way round each time, so the sensor's left and right match **Swap left/right**.

### ESP32-POE box

- Sized for **revision J or newer** boards (80 mm long). Revision F and older (75 mm) won't line up with the posts.
- The board sits component-side up toward the lid on three posts; fix it with **M2 self-tapping screws** (1.7 mm
  pilot holes).
- The Ethernet jack lines up with the opening in the end wall. Seal around the cable (silicone or a weatherproof
  RJ45 coupler) and give it a drip loop.
- The lid is a friction fit; add a bead of silicone or a screw if it needs to stay put outdoors.
- Not yet test-printed with a real board: check the fit before printing several.

See [Hardware, Wiring and Mounting](../docs/hardware-and-wiring.md) for wiring and mounting height.
