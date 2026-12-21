# Vehicles at the Wildbound board

BUG-00931. Closing Maple Court removed the street fleet and stopped drawing and updating borrowed rides. Confirmation now keeps cars and parked rides centered in the homestead yard or on the house footprint, paths or pools. Cars join the landmark so the renderer and driver use the same objects. Bikes and scooters parked at home wait for the party instead of timing out. After confirmation the expedition saves retained vehicles even when driven away.

The first Electron pass showed a ride prompt without the bike. Moving parked rides into the outdoor depth sort restored both bikes and scooters and keeps a player visible at equal depth. All 27 board, fleet and yard tests passed, including a save round trip and exclusion of a street car. Muted source Electron showed the RV, time machine, bike and scooter and exercised riding and driving. Test positions were staged. Obstacles and the opening mist still constrain movement.

Modified source at f9394947. Isolated test profile only. No package, launcher change or physical controller test.
