# Developer notes • Kaplan 10

## Entry points

Run commands from the extracted Kaplan-Dev directory. Python 3.12 and Node 24 were used for the default build. The main handoff is self-contained. No previous account, remote service, package installation or signing material is needed to build the HTML or local test APK.

1. The root build.py runs src/make.py and src/build.py in order. The first generates the base viewer from ready, make.py, upgrade.py and the JS/CSS/GLSL files. The second embeds prepared assets into an intermediate V9 HTML. These intermediate files are regenerated.
2. v10/integrate.cjs combines the five V10 JS sources and the vertex shader branch with the base viewer. It also edits the UI, dispatch hooks, truck lighting and collision logic. It expects specific strings. Update its anchors when refactoring the base. Test after every change. Avoid automatic global reformatting of the base before migrating those anchors.
3. Optional --apk rebuilds dist/Kaplan-V10-Test.apk from the current HTML and the included hash-checked android/Kaplan-V9.apk template. It reuses precompiled Java code and resources. It ignores Java edits. The template application ID ends in .nine and the output ID is il.streets.kaplan.nine.preview10. Storage is separate. Test signing uses a fresh ephemeral key. Rebuilding cannot update a previously installed copy with a different signature. Keep the supplied APK if you want the exact test binary. A regenerated APK has a different hash.
4. tools/original-v10.cjs is the historical standalone converter from before this source split. It is kept for provenance and is outside the build. Run the root build.py for new development.

## Native Android iteration

The Java entry point is src/Mobile/src/Main.java. It serves the local game at a synthetic origin, handles Android Back and invokes local Hebrew TTS when available. The current wrapper does not request network permission. Review audio queue timing on a device, especially Android QUEUE_FLUSH and slower voice engines.

For Java or native resource edits use android/build-sdk.sh on Linux with JDK 17 or 21, zip, Python, Node, Android platform 35 and Build Tools 35.0.0. Export ANDROID_HOME and KAPLAN_STORE as absolute paths, supply KAPLAN_PASS in the shell environment through a secret manager and run `bash android/build-sdk.sh`. It uses android/AndroidManifest.xml, src/Mobile/res and src/Mobile/src, and builds dist/Kaplan-V10-Dev.apk with ID il.streets.kaplan.devten, min API 28, target 35. Select a suitable development keystore with one key using the same store and key password. BT and PLATFORM can override the two SDK locations. Keep signing files outside version control. This separate native build script was shell syntax checked only. The delivered APK was built through the template path.

## Scene pipeline

Coordinates are metres with +X east, +Y north and +Z up. See src/credits.txt for origin, attribution and data limitations. Source geometry begins with prepared V7 inputs ready7 and old7.gz. Earlier GIS processing and a complete editable municipal map project are outside this handoff.

The prepared mesh and navigation files are already present. To regenerate after modifying the corresponding generators, use NumPy, Pillow and Node in src. The following steps overwrite generated source assets. Back up manual changes first.

```sh
cd src
python3 models.py
python3 cast.py
python3 cuts.py
python3 crowddata.py
python3 pathcheck.py
python3 paths.py
node bankbuild.js
cd ..
python3 build.py --apk
```

scenery.py is a historical source for crowddata.py. Run crowddata.py as shown. For changing permanent obstacles, update the path generation source as well as runtime collision checks. Vehicle routing currently filters affected cached paths at runtime.

For a fresh Blender staging file, run `blender -b --factory-startup --python-exit-code 1 -P tools/export-scene.py` from the root with Node on PATH. This overwrites art/Kaplan-V10-Scene.blend. Preserve a separate copy of artist edits. The static export contains the V9 world sectors and command post plus V10 vehicles and riders. It uses approximate materials, vertex colors and packed source textures. It excludes dynamic game state, live crowds, hit testing, runtime signage, WebGL lighting and animation. For the separate human cast, run `blender -b --factory-startup -P studio.py` inside src. Its output is written to src. Both included .blend files opened in Blender 4.3.2 with packed image data.

## Test status

- The regenerated V9 base matched the saved V9 HTML byte for byte. The modular V10 build matched the historical converter output byte for byte.
- Mesh regeneration matched decompressed mesh data, ready, cuts.js and crowd.js. Regenerating bank.js reproduced the 361 routes. Chromium touch viewport tests used Playwright with software WebGL. The live test covers right turn, walking, saving and re-entering the command post UI. The accelerated test exercises two 14-event runs, three decision points, save/resume, dispatch and route sampling. Its clock and control choices are scripted. See live-run.log, qa-run.log and verification.txt.
- For the browser tests install Python Playwright and point CHROME at a Chromium executable with WebGL 2 enabled. Run the tests in a disposable local test environment. The QA script creates a temporary instrumented HTML in dist. Use an idle machine to avoid timing errors with software rendering.

```sh
cd dist
python3 ../tests/live10.py
python3 ../tests/qa10.py
```

- Android apksigner verified the packaged V2 signature. No physical phone installation or performance test was performed. Check install, landscape safe areas, Hebrew voice availability, two-finger movement, background/resume, sustained heat and frame time on the target Galaxy. The crowd behavior and radio are scripted. The truck is parked. Additional officers populate the street while six dispatchable teams manage the incidents.
