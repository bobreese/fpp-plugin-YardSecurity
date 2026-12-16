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

### Olimex ESP32-POE (wired Ethernet, Power over Ethernet)

The [Olimex ESP32-POE](https://www.olimex.com/Products/IoT/ESP32/ESP32-POE/open-source-hardware) (or the isolated
ESP32-POE-ISO) runs a sensor over one Ethernet cable for both network and power: no Wi-Fi gaps and no charger
outdoors. It needs an IEEE 802.3af PoE switch or injector.

![Wiring: Olimex ESP32-POE to HLK-LD2450](wiring-esp32-poe-ld2450.svg)

Printable copy: [docs/wiring-esp32-poe-ld2450.png](wiring-esp32-poe-ld2450.png) (2000 x 1400).

| LD2450 | Wire colour (supplied cable) | ESP32-POE |
|---|---|---|
| 5V (+) | **Black** | EXT1 pin 1 (+5V) |
| GND | **Yellow** | EXT1 pin 3 (GND) |
| TX | **Red** | EXT2 pin 2 (GPI36) |
| RX | **White** | EXT1 pin 9 (GPIO4) |

- Pins are from Olimex's [ESP32-POE pinout](https://github.com/OLIMEX/ESP32-POE/blob/master/DOCUMENTS/ESP32-POE-PINOUT.png):
  EXT1 is the header on the left and EXT2 on the right (module at the top, Ethernet at the bottom), pin 1 at the
  top. Solder the pin headers that come with the board.
- The board's Ethernet chip uses GPIO17, so the radar uses GPI36 and GPIO4 (the same UART Olimex's own examples
  use). These two are also wired to the UEXT connector, so leave UEXT unused.
- On PoE, EXT1's +5V pin is an output good for up to 0.8 A (4 W shared with +3.3V), plenty for the radar's ~200 mA.
- **The ESP32-POE (not -ISO) has no isolation from the PoE supply:** unplug the Ethernet cable before connecting
  USB to a computer for the first flash. Later updates go over the network.
- The board is 75 x 28 mm, larger than the XIAO, and needs a weatherproof way in for the Ethernet cable.
- In that sensor's `esphome/yard-sensor-N.yaml`: switch the `board:` line to `common/board-olimex-esp32-poe.yaml`
  and un-comment `wifi: !remove` and `captive_portal: !remove` at the bottom (it uses Ethernet, not Wi-Fi). Forget
  the two lines and ESPHome stops with "Component ethernet cannot be used together with component wifi".

## Mounting

From Hi-Link's LD2450 manual:

- 1.5-2 m (about 5-6.5 ft) high, the board upright (antenna patches at the top), facing straight out across the
  area. Reliable tracking reaches about 6 m (20 ft).
- Mount it firmly: a sensor that moves in the wind sees false movement. It also senses a little behind itself, so
  keep moving things behind it away, or put a small metal plate behind (never in front of) the board.
- Keep swaying branches, inflatables and flags out of its view, and never aim two radars at each other (all are
  24 GHz).
- Enclosure front: plain plastic, either thin (1 mm or less) or about 3.9 mm thick ABS or PETG, with about
  6 or 12 mm between the radar and the cover. Ready-to-print boxes for the XIAO and the ESP32-POE that follow this
  are in [`enclosures/`](../enclosures/README.md).

## Animals and other false triggers

The LD2450 reports anything that moves and reflects enough radar back; it cannot tell a person from an animal.
Cats, dogs, raccoons and deer can trigger it, especially close in; squirrels and birds less often.

- Mount it 5-6.5 ft high and level, so ground-level animals are at the edge of its view.
- Raise **Must be there for** to about 1000-1500 ms: people walking in stay for seconds, a darting animal does not.
- Use **Ignore closer than** and the side limits to leave out bushes, fences and flower beds.
- Never use a metal enclosure or metallic paint in front of the radar.
