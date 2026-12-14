# Hardware, Wiring and Mounting

[← Back to README](../README.md)

## Parts (per area)

| Part | Notes |
|---|---|
| Seeed Studio XIAO ESP32C3 | USB-C. Plug in the small antenna that comes with it (U.FL socket) |
| HLK-LD2450 radar | Ideally with its cable: the socket is 4-pin, 1.5 mm pitch; the pin header is 2.0 mm pitch (not 2.54 mm) |
| Plastic weatherproof box | The radar sees through plastic, never metal or metallic paint |
| 5V 1A USB-C power supply | A data-capable USB-C cable for flashing |

## Wiring

XIAO ESP32C3 (pin names as printed on the board; the radar's data pins are 3.3V, so they connect directly):

![Wiring: XIAO ESP32C3 to HLK-LD2450](wiring-xiao-ld2450.svg)

Printable copy: [docs/wiring-xiao-ld2450.png](wiring-xiao-ld2450.png) (2000 x 1200).

| LD2450 | Wire colour (supplied cable) | XIAO ESP32C3 |
|---|---|---|
| 5V (+) | **Black** | 5V |
| GND | **Yellow** | GND |
| TX | **Red** | D7 (GPIO20) |
| RX | **White** | D6 (GPIO21) |

The colours are those of the 4-wire cable supplied with the JMT HLK-LD2450 5-pack: **black is +5V and red is TX**,
not the usual red for power. Another cable may use other colours, so if yours differs go by the LD2450's socket
order: 5V, RX, TX, GND.

An ESP32-WROOM-32 / 32U DevKit works too: radar TX to GPIO16, RX to GPIO17, 5V to VIN, and in each
`esphome/yard-sensor-N.yaml` switch the `board:` line to `common/board-esp32dev.yaml` (the line is there, commented).

## Mounting

From Hi-Link's LD2450 manual:

- 1.5-2 m (about 5-6.5 ft) high, the board upright (antenna patches at the top), facing straight out across the
  area. Reliable tracking reaches about 6 m (20 ft).
- Mount it firmly: a sensor that moves in the wind sees false movement. It also senses a little behind itself, so
  keep moving things behind it away, or put a small metal plate behind (never in front of) the board.
- Keep swaying branches, inflatables and flags out of its view, and never aim two radars at each other (all are
  24 GHz).
- Enclosure front: plain plastic, either thin (1 mm or less) or about 3.9 mm thick ABS, ideally with about
  12 mm between the radar and the cover.

## Animals and other false triggers

The LD2450 reports anything that moves and reflects enough radar back; it cannot tell a person from an animal.
Cats, dogs, raccoons and deer can trigger it, especially close in; squirrels and birds less often.

- Mount it 5-6.5 ft high and level, so ground-level animals are at the edge of its view.
- Raise **Must be there for** to about 1000-1500 ms: people walking in stay for seconds, a darting animal does not.
- Use **Ignore closer than** and the side limits to leave out bushes, fences and flower beds.
- Never use a metal enclosure or metallic paint in front of the radar.
