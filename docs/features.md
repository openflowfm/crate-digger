# Crate-Digger's features

Every feature the app has, each with the Storybook story that plays it. The stories are
the app rebuilt on Zen components and the `crate-digger` theme (`ui/`): the same screens
and flows as the shipping app (`app/`, still unchanged and shown as
`Crate-Digger/Original`), tightened up. They run on a fixture world (`ui/model/`): a
fixed catalogue of finds, the export folder, mix[flow]'s engine and the Live device, so
each story is the feature itself, played the way you'd use it, and the same every time.

A new feature gets a line here and a story in its area's file in `ui/screens/App/stories/`.

## Searching (`Crate-Digger/Search`)

| Feature | Story |
|---|---|
| The home screen: logo, the big search box, "Or add your own files" | Home |
| Search in plain words; results from every archive, mixed together, with a count | Dig |
| Each result's title, source, creator, year, track count and length | Dig |
| Album results fill in their tracks and length after the search | Dig |
| Results with no playable audio are left out | Dig |
| The license tag on each result: OK to release, OK with credit, Non-commercial, License unclear (hover for details) | License tags |
| Turn sources on and off in the sidebar, with a count for each | Sources |
| Nothing found: a hint to use simpler words | Nothing found |
| A source that doesn't answer says so; the others still show | Source down |
| Search again from the top bar | Search again |

## Listening (`Crate-Digger/Listen`)

| Feature | Story |
|---|---|
| Play a result; the player bar shows what's playing | Play a result |
| Click a result's small waveform to play from that spot | Play from the waveform |
| Space bar with nothing open plays the last sound from its beginning | Space bar replays |

## Trimming (`Crate-Digger/Trim`)

| Feature | Story |
|---|---|
| Click a result to open its trim panel: the whole waveform, start and end bars | Open the trim panel |
| Short sounds open with the whole clip selected | Short sound |
| Albums: pick the track to trim | Pick a track |
| Drag the start and end bars | Drag the bars |
| Fine-tune with « ‹ › » (0.1 s and 0.01 s) | Nudge |
| Zoom: whole clip, selection, start, end, in and out | Zoom |
| Scroll over the waveform to zoom, sideways or Shift to move along it | Scroll to zoom |
| Play from start, Play end, Stop | Play the section |
| Space bar plays from the start bar, again to stop | Space bar |
| Key and scale, notes, relative key, and BPM with half and double time, each with how sure it is | Key and BPM |
| Add section to crate | Add to crate |
| Export just this section | Export a section |

## Your own files (`Crate-Digger/Your files`)

| Feature | Story |
|---|---|
| Add your own files: they're listed under Your files and open like any result | Add files |
| Drag files from Finder onto the window | Drop files |
| Add the whole file to the crate | Add whole file |
| Adding a file twice says it's already there | Already added |
| Files that aren't audio are refused | Not audio |

## The crate (`Crate-Digger/Crate`)

| Feature | Story |
|---|---|
| Sections and whole files in the crate, with their times; the sidebar count | Crate |
| Remove from the crate | Remove |
| "Crate" in the sidebar jumps to it | Show crate |

## Exporting (`Crate-Digger/Export`)

| Feature | Story |
|---|---|
| The Export window: where it saves, the format, credits.txt | Export window |
| The first export picks the folder; then it's remembered | First export |
| Change… picks a different folder | Change folder |
| Export the crate: numbered WAVs and credits.txt, then the Done screen | Export the crate |
| New dig starts over | New dig |

## Stem separation (`Crate-Digger/Stems`)

| Feature | Story |
|---|---|
| Without mix[flow] the screen says so, and the rest still works | No mix[flow] |
| From your crate: Separate each, or Add all | From the crate |
| Separate stems straight from the trim panel | From the trim panel |
| Pick a model; see how long it should take | Pick a model |
| Separate: progress, then each stem to play; almost silent stems start unticked | Separate |
| Separate all, then Export all stems | Separate all |
| Export the ticked stems, named with the stem | Export stems |
| Add the ticked stems to the crate | Stems to crate |
| Add your own files straight into stem separation | Add files to stems |

## In Ableton Live (`Crate-Digger/Live`)

| Feature | Story |
|---|---|
| Inside the Live device: → Live buttons appear | Live device |
| Send a section to Live | Send to Live |
| Session slot or Arrangement playhead | Session or Arrangement |
| Send the whole crate to Live | Send the crate |

## Settings (`Crate-Digger/Settings`)

| Feature | Story |
|---|---|
| The Settings window: Freesound key, sound check | Settings |
| Save a Freesound key: Freesound turns on as a source | Freesound key |
| Play test beep | Test beep |
