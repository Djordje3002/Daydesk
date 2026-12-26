<p align="center"><img src="./mark.svg" width="64" alt="DK monogram"></p>

<h1 align="center">Daydesk</h1>

<p align="center">Explore my portfolio from a desk. Open the laptop, flip through Field Notes or sketch something of your own.</p>

<p align="center"><a href="https://djordje3002.github.io/Daydesk/"><strong>Explore the desk ↗</strong></a> &nbsp; · &nbsp; Three.js · AI engineering · Full stack · iOS</p>

[![Daydesk object guide. Field Notes opens the notebook, the laptop shows six projects, the sketchpad exports a drawing and the orange disk launches Slipstream.](docs/desk-map.svg)](https://djordje3002.github.io/Daydesk/)

[How it works](#inside-the-scene) · [Run locally](#run-locally)

## Start with the laptop

Open **Projects** to browse six builds in Finder, or open **index.html** to edit a working portfolio page. Press **Esc** to step back. Pick up the notebook for the story behind the work, or select the orange disk to play **Slipstream**. The **Index** takes you straight to any object.

## Explore

Select an object or its **+** marker. The **Index** opens the same destinations from a list. Press **Esc** to close an app, then again to leave the object.

| Object | Try this |
| --- | --- |
| MacBook | Drag windows, minimize an app, zoom with the green button or use **View → Larger display**. Search apps and projects with **⌘ K** or **Ctrl K**. |
| Field Notes | Turn through three spreads about my work, terrain reconstruction and interaction design. Use the page buttons, swipe, or press the arrow keys. |
| Sketchpad | Draw with a finger, mouse or pen. Try six colours, brush size, eraser, undo, clear and PNG export. |
| Orange disk | Launch **Slipstream**, an original arcade driving game. Steer with ← and → or hold either side of the road. Collect diamonds and avoid barriers. Space pauses or resumes. |
| iPhone 18 concept | Copy my public email, visit GitHub and LinkedIn or download my contact card. |
| Art prints | Browse five wallpapers and set one on the laptop. |
| Desk clock | Start a 25-minute focus session or a five-minute break. The clock shows Belgrade time outside a session. |
| Lamp and mug | Switch to warm night lighting or take a sip of coffee. |

## On the laptop

The MacBook-style desktop runs entirely in your browser. Use the Dock to switch apps. Reopen a minimized app to return to the same view.

- **Finder** filters six projects by discipline and keyword, with live demos and repository links.
- **Code** opens a local three-file web project. Edit `index.html`, `style.css` and `script.js`, then click **Run** or press **⌘ Enter** or **Ctrl Enter**. The preview runs inside a sandboxed frame. Click **Shuffle project** in the starter page to see the JavaScript at work. Use the download arrow for a standalone HTML file. Your edits stay on this device.
- **Notes** saves three editable notes locally and exports plain text.
- **Terminal** supports history and portfolio commands. Try `ls`, `cat style.css`, `code script.js`, `projects` or `whoami`.
- **Photos** changes the wallpaper. **Contacts** exports a vCard. **Arcade** opens Slipstream.

The room uses a generated Belgrade-inspired skyline behind modeled window frames. The hardware and desktop are interactive design concepts.

**Last ferry** · One of five original laptop wallpapers. Select the art prints on the desk to change the background.

[![Last ferry, the original sunset wallpaper on the Daydesk laptop](wall.jpg)](https://djordje3002.github.io/Daydesk/)

## Selected projects

| Project | What to look for |
| --- | --- |
| [Cove](https://djordje3002.github.io/Cove/) | Change a pool’s shape and watch the water and reflections respond. |
| [TerrainLab](https://djordje3002.github.io/TerrainLab/) | Compare learned elevation reconstruction with interpolation. |
| [Aether CRM](https://djordje3002.github.io/Aether-CRM/#orbs) | Explore an interactive CRM concept with particle-based visualisations. |
| [Casebook](https://github.com/Djordje3002/Casebook) | Follow the policy evidence behind a support decision. |
| [BetterRest](https://github.com/Djordje3002/BetterRestIOS) | See a Core ML model integrated with SwiftUI. |
| [Veyra Aviation](https://djordje3002.github.io/VeyraAviation/) | Travel from a cabin window to a globe of destinations. |

## Inside the scene

The desk uses Three.js and WebGL. The model is constructed at runtime from rounded boxes, lathed profiles, swept curves and custom leaf geometry. A directional light, hemisphere light, warm lamp and soft contact shadows give the objects depth.

The laptop, book and phone use real HTML controls. A projection matrix maps the corners of each interface onto a surface in the 3D scene. Moving the camera into alignment lets text stay selectable and controls respond to normal browser input. Portrait phones get a larger reading view. A compact menu handles browsers without WebGL.

| File | Responsibility |
| --- | --- |
| [scene.js](scene.js) | Models, lights, materials, camera, hit testing and HTML projection |
| [desk.js](desk.js) | Navigation, focus transitions, sound effects, accessibility and lighting state |
| [apps.js](apps.js) | Project data, notebook, clock, sketchpad, gallery and game |
| [mac.js](mac.js) · [mac.css](mac.css) | Desktop, app windows, Finder, Notes, Terminal, Spotlight and phone |
| [editor.js](editor.js) | Editable local web project, isolated preview and single-file export |
| [desk.css](desk.css) | Responsive interfaces, paper turns and reduced motion |
| [index.html](index.html) | Semantic controls and application surfaces |
| [three.min.js](three.min.js) | Locally bundled Three.js r188 subset and geometry utilities, under the [MIT license](THREE-LICENSE.txt) |

## Run locally

Clone the repository and serve its root with Python 3.

```sh
git clone https://github.com/Djordje3002/Daydesk.git
cd Daydesk
python3 -m http.server 8000
```

Open [localhost on port 8000](http://localhost:8000/). There is no build step, package install or API key. GitHub Pages serves the root of `main`. All runtime assets use relative URLs.

### Personalise

- Change `links`, `projects` and `spreads` in [apps.js](apps.js). Update the name in [index.html](index.html) as well.
- Replace [wall.jpg](wall.jpg) with a landscape wallpaper. [prints.jpg](prints.jpg) contains four landscapes arranged in two rows. The oak texture and illustrations were generated for this project.
- Adjust object positions for landscape and portrait separately in `layout()` inside [scene.js](scene.js).

### Storage and controls

Code drafts, notes, sketches, the best game score, lighting and wallpaper preferences stay in this browser’s local storage. Export important drawings before clearing browser data. The terminal accepts a small set of portfolio commands and has no shell access. Audio effects are opt-in. The interface respects reduced motion and supports keyboard navigation through the Index.

[![Four alternate wallpapers on the desk](prints.jpg)](https://djordje3002.github.io/Daydesk/)

<p align="center"><a href="https://github.com/Djordje3002">GitHub</a> &nbsp; · &nbsp; <a href="https://www.linkedin.com/in/djordjekartaljevic/">LinkedIn</a></p>

[Explore the desk ↗](https://djordje3002.github.io/Daydesk/) · [More interactive projects](https://github.com/Djordje3002#03--creative-development--3d)
