# Screenshot text and GIF evidence

BUG-00881 and BUG-00882. The feedback form previously supported still capture and drawing only. Text uses the current color, independent font size and optional colored fill. Click to position, Enter to place, Shift+Enter for a new line, or save with the draft in place.

Add GIF beside Screenshot records the full game or a dragged region. Desktop uses the existing game capture bridge and compact controls. Browser mode requests display sharing. GIFs are local, silent, up to 10 seconds or about 12 MB, targeting 8 fps within 640 by 480. Review before attaching. GIFs skip still annotation to preserve motion.

Rebuilt feedback/index.html from modified cefaa602. No packaged game, launcher or save profile changes. The isolated muted Electron feedback smoke test covered PNG pixels, tool switching, small windows, region selection, cancellation, window restoration, looping multi-frame GIF decode and saved evidence. Four Node feedback tests and four Electron navigation sizes passed. Browser sharing, visible game focus and recording limits were not manually tested.
