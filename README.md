**The number of menu items depends on the installed modules.**

Shops such as Merchant, Vanguard, crafting and fishing open through an NPC that sells them. Proxy Menu saves that NPC as soon as it comes into view. The server gives NPCs new ids every time it restarts, so after a server restart, go to Highwatch once (Velika for the Peddler and Guardian). If one of these shops doesn't open, Proxy Menu says so in chat and where to go.

Bank, guild bank, and wardrobe do not need a nearby NPC.

## Commands

| Toolbox (`/8`) | Hotkey | Description |
| --- | --- | --- |
| **m** | Ctrl+Shift+M | Open the menu |
| **m $dang** | Ctrl+Alt+H | Vanguard teleport to dungeons |
| **m $setting** | Ctrl+Alt+S | Extra settings |

![](https://i.ibb.co/QfQMZHR/image.png)
![](https://i.ibb.co/55Wps3V/image.png)

## Supported mods

Partial control for these modules:

| Mod | Description | URL |
| --- | --- | --- |
| Boss Helper | Find Amadjuak token merchants | https://github.com/hsdn/Boss-Helper |
| Tera Guide | Dungeon hints | https://github.com/hsdn/tera-guide |
| Translate chat | Auto-translate chat | https://github.com/hsdn/translate-chat |
| Box-opener | Auto-open boxes | https://github.com/tera-private-mods/generic-box-opener-item-user |
| Rootbeer | Auto-farm beer from Bamarama boxes | https://github.com/hsdn/rootbeer |
| Auto accept lfg | Auto-accept LFG party invites | https://github.com/hsdn/auto-lfg-accept |
| Auto guild invite | Auto-invite to guild | https://github.com/hsdn/auto-guild-invite |
| Anti cc | Anti knockback | https://github.com/hsdn/anti-cc |
| Unicast | Outfits and accessories | https://github.com/tera-private-mods/unicast-100 |
| Auto pet | Auto-summon / feed pet and use its buff | https://github.com/tera-private-mods/auto-pet |
| Auto Bank | Auto-store items in the bank | https://github.com/tera-private-mods/auto-bank |
| Fps Utils | | https://github.com/tera-private-mods/fps-utils |
| Auto Loot | | https://github.com/tera-private-mods/auto-loot |
| Auto Guildquest | Auto-turn in guild quests | https://github.com/tera-private-mods/Auto-Guildquest |
| Wings of Darkan | Auto-summon Darkan wings | https://github.com/FrostSigil/Darkhan-Wings |

## Update

23.08.23
- Merchants can be learned from Castanica or Highwatch. Visiting those cities is enough for most shops (specialty shops such as Marks are only in Velika). More cities and outposts may be added later.
- One-click auto box open. Enable it in extra settings or with `m autobox`. Set the delay between boxes with `m boxdelay [milliseconds]`, for example `m boxdelay 150`.
- Vanguard dungeon and event teleports updated for Menma (works in dungeons and in combat, unlike the Vanguard window).

19.09.23
- Added Vanguard teleports to Lilith's Keep and Sky Cruiser.

13.11.23
- Updated Vanguard dungeon teleports.
- Improved skip-cutscene (no more camera snap toward bosses in Tenebris and Leander's Workshop).

25.02.24
- Separate command to disable new brooch animations: `m brooch`

15.02.24
- Added merchant NPCs from major cities and Island of Dawn.

10.12.24
- Menu and chat messages are English only.

06.12.26
- When the server refuses a shop that needs an NPC, Proxy Menu now says so in chat and where to go to refresh that NPC. Before, nothing happened. The usual cause is a server restart, which gives every NPC a new id.
- NPCs saved on other servers are no longer tried. They never open a shop on this one.
- Dungeon teleport: Corrupted Skynest and Forbidden Arena [Undying Warlord] now have one button each for normal and hard.
- Dungeon teleport: the server only lists the dungeons for your character's level. Proxy Menu now remembers every dungeon the server has listed for any of your characters, and shows the ones at or below your level under "Other dungeons on this server". The server allows those if your item level is high enough.
- City (Vanguard store) now says in chat when the server doesn't move you, for example below level 65.

15.12.26
- Saved data is kept when the settings version changes: the per-server shop NPCs and dungeon lists were wiped before.
- `just` teleports (blink, up, down, x, y, z, save, loc) and their hotkeys no longer fail before your first step in a zone: they use your spawn point, or say in chat that there is no position yet. A loading screen starts over from the new spot, never from the last zone's.
- The Yes / No buttons when deleting a teleport bookmark now delete Proxy Menu's bookmark. They ran another mod's `tp` command.
- Hotkeys taken by another program or a second game window are listed in chat and left alone (unloading Proxy Menu no longer removes them). `m hotkey` keeps the old hotkey when the new one is taken.
- `m circle` only takes a number. A turn rate saved as text is repaired.
- Shops that need an NPC only use this server's saved NPC, never one saved on another server.
- `m journal` uses the location book on your premium bar as the server sends it.
- `m cha` waits until the server has said which channel you are on.
- Works in the Toolbox console (CLI) version, which has no hotkeys.
- config.json is only written when a shop NPC changes, not every time one comes into view.
- The server's exit/kick message (S_EXIT) reaches the game and other mods again.

## Credits

- **[Enndy1005](https://github.com/Enndy1005)** — English translation help.
