# 🚁 Ultimate Drone Simulator – Prototyp

Ein extrem realistischer 3D-Drohnen- & Militärsimulator als Spiel-Web-App.

## Architektur (sauber & modular)

```
drone-simulator/
├── server/                 # Node.js + Express + Socket.io (Multiplayer-Backend)
│   ├── index.js            # Spielzustand, Spieler, Drohnen, Chat, Welt-Tick
│   └── package.json
├── public/                 # Client (Three.js, cannon-es, ES Modules)
│   ├── index.html          # Einstieg + Menü + HUD
│   ├── css/
│   │   ├── style.css       # Anthracite-Design, Menü, Buttons
│   │   └── hud.css         # Flug-HUD, Attititude, Mini-Map
│   ├── js/
│   │   ├── config.js       # Zentrale Konfiguration (Physik, Drohnen, Welt)
│   │   ├── core/
│   │   │   ├── Game.js     # Haupt-Engine, Spielschleife, Rendering
│   │   │   └── Input.js    # Tastatur/Maus/Gamepad-Eingaben
│   │   ├── world/
│   │   │   ├── World.js    # Tag/Nacht, Wetter, Gebäude, Beleuchtung
│   │   │   ├── Terrain.js  # Prozedurales Gelände (Höhenkarte + Physik)
│   │   │   ├── Building.js # Gebäude mit Kollisionskörpern & Schaden
│   │   │   └── Weather.js  # Regen, Schnee, Nebel, Partikel
│   │   ├── drone/
│   │   │   ├── Drone.js    # Drohnen-Entität (Modell, Zustand, Kamera)
│   │   │   ├── DronePhysics.js # Quadrocopter-Flugphysik (PID, Schub, Drehmoment)
│   │   │   └── Camera.js   # FPV, Third-Person, GPS, Zoom-Kameramodi
│   │   ├── ui/
│   │   │   ├── HUD.js      # Echtzeit-Flugdaten, System-Meldungen
│   │   │   └── Menu.js     # Startmenü, Drohnenauswahl, Einstellungen
│   │   ├── simulation/
│   │   │   ├── DamageSystem.js # Kollisionen, Drohnen-/Gebäudeschaden
│   │   │   └── XPSystem.js     # XP, Level, Fortschritt
│   │   └── multiplayer/
│   │       └── Network.js  # Socket.io-Client, Remote-Drohnen, Chat
│   └── assets/             # Texturen, Modelle, Sounds (Platzhalter)
```

## Steuerung (Prototyp)

| Taste | Funktion |
|-------|----------|
| `WASD` | Nick / Rollen (Vor, Zurück, Links, Rechts) |
| `Q` / `E` | Gier nach links / rechts |
| `Leertaste` | Gas / Aufsteigen |
| `Shift` | Absteigen |
| `B` | Motoren bewaffnen (Arm) |
| `C` | Kamera-Modus wechseln (FPV ↔ Third-Person ↔ GPS ↔ Zoom) |
| `+` / `-` | Zoom ein / aus |
| `M` | Menü öffnen / schließen |
| `Mausklick` | Pointer-Lock aktivieren (Freie Sicht) |

## Starten

### Entwicklungsserver
```bash
cd /workspace/drone-simulator/server
npm install
npm start
# Dann http://localhost:3000 öffnen
```

### Ohne Server (statisch)
Die `index.html` kann direkt im Browser geöffnet werden (Multiplayer funktioniert dann nicht, da kein Socket.io-Server erreichbar ist).

## Features (Prototyp, Phase 1)

✅ Realistische 3D-Welt mit prozeduralem Terrain (Hügel, Täler, Berge)  
✅ Steuerbare Drohne mit Quadrocopter-Physik (PID-Regler, Schub, Luftwiderstand)  
✅ Drei Drohnentypen (CivilExplorer, FPV Racer, Cargo Lift) mit unterschiedlichen Eigenschaften  
✅ FPV-Kamera mit Attititude-Indikator (Kunsthorizont)  
✅ Third-Person, GPS- und Zoom-Kameramodi  
✅ Professionelles HUD (Höhe, Geschwindigkeit, Akku, Signal, GPS, Zoom, Uhrzeit, Wetter)  
✅ Tag-Nacht-Zyklus mit dynamischer Sonnenbeleuchtung und Schatten  
✅ Wetter-System (klar, Regen, Sturm, Schnee, Nebel mit Partikeln)  
✅ Gebäude mit Kollisionskörpern und Schadenssystem  
✅ Mini-Map mit Richtungsanzeige  
✅ Menü-System (Start, Drohnenauswahl, Einstellungen)  
✅ Multiplayer-Grundlage (Socket.io, Spieler-Verbindung, Drohnen-Synchronisation, Chat)  
✅ XP- und Levelsystem  
✅ Saubere ES-Module-Architektur, Fehlerbehandlung, Performance-Optionen  

## Geplante Erweiterungen (Phase 2+)

- Militär-Simulationsmodus (Aufklärungsdrohnen, Panzer, KI-Einheiten, fiktive Länder)
- Großes offenes Welt-Kartensystem mit Städten und Dörfern
- Voller Multiplayer mit Teams, Ranglisten, Events
- Fotorealistische Texturen und 3D-Modelle (keine Platzhalter)
- Schadenssystem mit sichtbaren Zerstörungen, Rauch, Trümmern
- Strategische Weltkarte mit Länder-Konflikten
- Speichersystem (LocalStorage / Datenbank)

## Technologie-Stack

- **Rendering:** Three.js (r160) – WebGL, Schatten, Nebel, PBR-Materialien
- **Physik:** cannon-es – Rigid Body, Heightfield (Terrain), Kollisionen
- **Netzwerk:** Node.js, Express, Socket.io
- **Styling:** CSS3 (CSS-Variablen, Flexbox, Animationen)
- **Schriftarten:** Rajdhani (UI), Share Tech Mono (HUD/Daten)

## Hinweis zu Militär-Inhalten

Der Militär-Simulationsmodus ist eine **fiktive Spielmechanik**. Alle Kampfeinheiten, Fahrzeuge und Konflikte dienen ausschließlich der Simulation innerhalb des Spiels und haben keinen Bezug zu realen Ereignissen oder Einheiten.

---

© 2026 Ultimate Drone Simulator – Fiktive Simulation
