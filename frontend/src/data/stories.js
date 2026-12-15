export const stories = [
  [
    'the skyline burns bright above the bay as we sweep through the bend and race past the lights on the waterfront',
    'a radio crackles in the tunnel and a familiar voice tells me to take the next left before the bridge begins to rise',
    'the last ferry is leaving the dock and my brother has the tickets in his coat so we follow the sound of the horn',
    'every light on the pier goes dark except for a small blue sign that points us toward the old fish market',
    'a paper boat floats along the flooded street and for one quiet moment it pulls ahead of us at the crossing',
    'we find a postcard under the seat and spend the rest of the night looking for the lighthouse in the picture',
  ],
  [
    'a cold wind rolls down the mountain as the engines echo through the valley and the first snow falls on the winding road ahead',
    'the ranger waves us down at the pass and a family of deer steps out of the fog one by one',
    'we stop at the frozen lake to check the map and hear the sound of a train coming from deep inside the mountain',
    'at dawn the clouds part below us and we see the little red roof of the cabin we have been trying to reach all winter',
    'the old road ends at a wall of snow but a single set of tracks leads through the pines to a wooden bridge',
    'a bell rings twice across the valley and the cable car starts to move just as we reach the station',
  ],
  [
    'the desert sky turns gold as a trail of dust rises behind the convoy and the canyon walls sweep past in a blur of red stone and shadow',
    'we lose sight of the lead car in a cloud of dust until a pair of red lights appears beside the dry river bed',
    'someone has drawn a star on the map where the road turns south and we arrive just in time to see a rocket lift off',
    'the wind uncovers a strip of black pavement beneath the sand and we follow it to a town with only one working light',
    'we pass a lonely diner at sunset and the same diner again an hour later before we realize that the compass is broken',
    'the rain finally reaches the valley and the smell of wet stone fills the car as we roll down the hill',
  ],
]
export function nextStory(track, previous) {
  const options = stories[track].filter((story) => story !== previous)
  return options[Math.floor(Math.random() * options.length)]
}
