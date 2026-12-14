# Notes / Assumptions and License

[← Back to README](../README.md)

## Notes and assumptions

- Yard Security runs on its own FPP (for example a spare Pi 3 named `Yard-Security`) and sends commands to your
  show player. It can run on the show player itself, but a separate box keeps the show player focused on the show.
- Distances are in feet on the page; the sensors report millimetres.
- The HLK-LD2450 tracks moving people reliably to about 6 m (20 ft). A person standing perfectly still may drop
  out after a while; **Stay lit after they leave** covers short gaps.
- Tested on FPP 10.4 and 10.5 with a Raspberry Pi 3, Seeed XIAO ESP32C3 boards and ESPHome 2026.10.2.
- The radar cannot tell people from animals; see [Animals and other false triggers](hardware-and-wiring.md#animals-and-other-false-triggers).

## License

GPL-2.0, see [LICENSE](../LICENSE).
