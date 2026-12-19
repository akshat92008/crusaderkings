# Reign 1450 | Private playtest

Extract the complete `Reign-1450-Playtest.zip` archive before launching. The browser preview runs locally with Python 3.8 or newer. It requires no account or online game service.

- On macOS, open Play.command or run `python3 launch.py` from the extracted folder.
- On Windows, open Play.bat or run `py -3 launch.py` in that folder.
- Use Demo.command or Demo.bat for the 1450–1480 preview. The four starts are Vijayanagara, France, the Ottomans and Ming. The full preview retains the other campaigns. The demo uses a different port so browser saves remain separate.
- Keep the terminal open while playing. Press Ctrl+C there to stop the server. Opening index.html directly will prevent the game from loading its campaign data.

To check the download, run `shasum -a 256 -c Reign-1450-Playtest.zip.sha256` beside the ZIP on macOS. On Windows compare `Get-FileHash Reign-1450-Playtest.zip` with the supplied checksum. The archive name comes from `scripts/release.json` in the source repository.

## Playtest route

Start Vijayanagara. Open the capital and switch the Steward to Auto. Advance a month and check the construction queue. The Steward leaves 300 gold and 50 food in reserve. The council offers separate standing orders for each office. Existing assignments finish when you switch back to manual.

In a practice battle, choose a deployment, select a regiment and place it on a free tile. Try keeping cavalry in reserve. Begin the attack, use a regiment order, or use Auto-resolve during deployment to run the same simulation without waiting for animation. Export your campaign before clearing browser storage.

## Build status

This is an internal browser build. The Electron wrapper is included as source. Signed Windows and macOS installers are outstanding. The build uses generated capital art and a synthesized score. No commercial clearance is claimed for the existing art collection. The historical asset register covers older versions and includes files deliberately excluded from this build. The current contents and hashes appear in www/data/runtime-asset-manifest.json.

Commercial release requires a successful long-run balance and timing test, visual and input testing on the target machines, an asset review and external playtests. No public release has been made.

## Deccan court playtest

Start Vijayanagara, open Crown and choose a diplomatic mission or army training. Complete the assignment by advancing months. Return to Crown, review the capital and queue the market or granary. After construction, choose between ministerial patronage and a public charter. Check the court record after a succession. A practice battle leaves the campaign untouched.

For an uncoached study, record the build, device, prior strategy experience, minutes until the first choice, active minutes, chosen route, first stalled action, and whether the player returned. Ask which choice changed their realm and what they would try on a second run. Collect only with permission.
