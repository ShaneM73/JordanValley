# Jordan Valley: Old Springfield in 3D

A walkable 3D landscape of Jordan Valley and old Springfield, Missouri, in **October 1910** and **October 1927**.

### ▶ [Open the app](https://shanem73.github.io/JordanValley/)

[![Brick City on Mill Street in 1927](docs/brick-city-1927.jpg)](https://shanem73.github.io/JordanValley/)

It runs in a modern browser on a computer, tablet or phone. Nothing to install.

## What you can do

- **Walk or fly** anywhere in the valley and the wider city
- **Switch between 1910 and 1927**, or compare them side by side with a slider
- **Watch the streets move**: people in the dress of each year, horse-drawn carriages, early autos and streetcars
- **Follow a steam train**: Frisco and Missouri Pacific trains with the engines and cars of each year run on the mapped tracks
- **Listen**: talk, laughter, horns, hooves, streetcar gongs and whistles near the street, and music of the time from above
- **Change the look**: realistic, oil painting, black and white film, or two science fiction holograms, one blue and one made of falling green code
- **Visit Brick City**, today's home of Art and Design at Missouri State University, modeled from old and current photos
- **See Central High School**, Greenwood Laboratory School in both years, the early Missouri State campus, Drury College, the Frisco depots and the Public Square
- **Drive Route 66** through town in 1927
- **Click a building** for its date, its source and how certain the evidence is

| | |
|---|---|
| ![Mill Street at Boonville, 1927](docs/mill-street-1927.jpg) Mill Street at Boonville, 1927 | ![Jordan Valley, 1910](docs/jordan-valley-1910.jpg) Jordan Valley, 1910 |
| ![Springfield High School, 1910](docs/central-high-1910.jpg) Springfield High School, now Central High, 1910 | ![Boonville Avenue, 1910](docs/boonville-1910.jpg) Boonville Avenue, 1910 |
| ![Passenger train, 1910](docs/train-1910.jpg) Passenger train, 1910 | ![Passenger train at the depot, 1927](docs/train-1927.jpg) Passenger train at the depot, 1927 |
| ![Greenwood School bungalow, 1910](docs/greenwood-1910.jpg) Greenwood School bungalow, 1910 | ![Greenwood Training School, 1927](docs/greenwood-1927.jpg) Greenwood Training School, now Hill Hall, 1927 |
| ![Blue hologram style, 1910 and 1927 compared](docs/style-hologram.jpg) Blue hologram, 1910 and 1927 compared | ![Blue hologram of a passenger train, 1927](docs/hologram-train.jpg) Blue hologram of a passenger train, 1927 |
| ![Green code hologram, 1910 and 1927 compared](docs/style-code.jpg) Green code hologram, 1910 and 1927 compared | ![Green code hologram of a passenger train, 1927](docs/code-train.jpg) Green code hologram of a passenger train, 1927 |
| ![Oil painting style](docs/style-oil.jpg) Oil painting style | ![Black and white film style](docs/style-film.jpg) Black and white film style |

## Controls

| Action | Computer | Touch screen |
|---|---|---|
| Look | Drag | Drag |
| Move | W A S D or arrow keys | Round pad |
| Go faster | Hold Shift | |
| Rise or descend | E and Q | Up and Down buttons |
| Travel | Double-click a place, click the map, or use **Travel to** | Tap the map, or use **Travel to** |
| Change year | Press 1 or 2 | 1910 and 1927 buttons |
| Pause or start people, traffic and trains | **Motion** button | **Motion** button |
| Turn sound on or off | **Sound** button | **Sound** button |

## How accurate is it?

Building outlines in the valley come from the 1933 Sanborn fire insurance map. Terrain comes from USGS lidar. Building fronts around Brick City follow photos from 1906 to the present.

Every building is marked **documented**, **inferred** or **guessed**. Choose **How certain it is** in the app to see this on the landscape, or open **Research** for the full table and source links. 1927 is better documented than 1910. Most houses outside the valley are typical examples, not specific homes. People, traffic and trains are representative too. Engine types follow the Frisco steam roster, but train makeup and timing are typical, not taken from timetables. Street sounds are modern recreations and spoken lines are invented. The 1927 music comes from real records of 1922 to 1924.

## Run it yourself

The app is a static site with no build step. It needs a local web server:

```bash
git clone https://github.com/ShaneM73/JordanValley.git
cd JordanValley
python3 -m http.server 8000
```

Then open http://localhost:8000.

| Path | Contents |
|---|---|
| `js/data.js` | Buildings, streets, rails, sources and the research table |
| `js/city.js` | Citywide streets, railroads and creeks |
| `js/brick.js` | Detailed Brick City buildings |
| `js/life.js` | People, carriages, autos and streetcars |
| `js/rail.js` | Steam trains |
| `js/sound.js` | Street sounds and music |
| `js/style.js` | Oil painting, black and white film and hologram styles |
| `js/world.js` | Terrain, textures and the rest of the 3D scene |
| `js/app.js` | Movement, map, labels and controls |
| `data/` | Lidar elevation grids |
| `audio/` | Sounds, music and [their credits](audio/CREDITS.md) |
| `vendor/` | three.js and fonts |

## Credits

- Terrain: USGS 3D Elevation Program (public domain)
- Streets, railroads and creeks: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, Open Database License
- Historical maps and photos consulted: Missouri State University, Springfield-Greene County Library District, and National Register of Historic Places files at Missouri State Parks. The app links to them and does not include copies.
- Music and sounds: see [audio/CREDITS.md](audio/CREDITS.md)
- [three.js](https://threejs.org) (MIT), Besley and Public Sans fonts (SIL Open Font License)

Code is released under the [MIT License](LICENSE). The three `m10` music files are CC BY-NC-SA 4.0. Data in `js/city.js` derived from OpenStreetMap stays under the Open Database License.
