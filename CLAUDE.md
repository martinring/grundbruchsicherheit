# Grundbruchsicherheit - Development Guidelines

## Project Overview
A client-side web application for calculating foundation bearing capacity (Grundbruchsicherheit) according to DIN 4017:2006-03 / Eurocode 7.

## Tech Stack
- Vanilla JavaScript (ES modules)
- Modern CSS (Grid, Custom Properties)
- Bun for local development
- Cloudflare Pages for deployment

## Development Commands
```bash
bun run dev     # Start local development server on port 3000
```

## Project Structure
```
public/
├── index.html              # Main application
├── styles/
│   ├── main.css           # Main styles (imports others)
│   ├── variables.css      # CSS custom properties
│   ├── components.css     # UI component styles
│   └── visualization.css  # SVG diagram styles
└── js/
    ├── main.js            # App entry point
    ├── state.js           # Reactive state management
    ├── calculations/      # DIN 4017 formulas
    ├── components/        # UI components
    ├── visualization/     # SVG rendering
    └── utils/             # Helpers
```

## Coding Conventions

### JavaScript
- ES modules with explicit .js extensions in imports
- Functional style, pure functions for calculations
- State managed through reactive state object
- No build step - runs directly in browser

### CSS
- CSS custom properties for theming in variables.css
- BEM-like naming: `.component`, `.component__element`, `.component--modifier`
- Mobile-first but dense professional layout

### German Language
- All UI text in German
- Use correct engineering terminology
- Decimal separator: comma (handled by toLocaleString('de-DE'))

## DIN 4017 Calculation Reference

### Main Formula
```
σ0f,k = c · Nc + γ1 · d · Nd + γ2 · b' · Nb
```

### Coefficient Structure
- Nc = Nc0 · νc · ic · λc · ξc
- Nd = Nd0 · νd · id · λd · ξd
- Nb = Nb0 · νb · ib · λb · ξb

### Partial Safety Factors (γR,v)
- BS-P: 1.4
- BS-T: 1.3
- BS-A: 1.2

## Testing
Verify calculations against DIN 4017 Beiblatt 1 example values.
