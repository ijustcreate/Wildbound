# Touch Guard and Attack

Holding Guard on the browser touch controls keeps the regular guard input active and moves the button with the captured pointer. Attack lights up when the pointer enters its circle. Releasing there sends the existing Guard + Attack input so the sword dash starts on the attack release. Guard returns to its original position on release, cancellation, lost capture, or when the touch overlay is reset. The gesture works in portrait and landscape.

Web build 1.2.346 packages clean source `7247947532360462f06aaa31924e172f01d8c177`. Play at the [permanent Alpha link](https://ijustcreate.github.io/Wildbound/alpha/) with the usual browser save profile.

The build passed 37 focused combat tests and iPhone-sized WebKit checks for pointer motion, Guard held during the drag, a single sword dash on release, cancellation, release outside Attack, and ordinary Attack. Physical iPhone testing remains open.
