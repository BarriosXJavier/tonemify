# Tonemify

Tonemify is a web application designed to help users generate, prototype and manage shadcn themes effortlessly. With a user-friendly interface and powerful features, Tonemify allows you to fine tune your themes with ease.

## Features

- **Theme Generation**: Create custom themes using a simple and intuitive interface.
- **Theme Management**: Save, edit, and delete your themes as needed.
- **Responsive Design**: Works seamlessly on both desktop and mobile devices.
- **Dark Mode Support**: Easily switch between light and dark themes.
- **Clipboard Integration**: Copy your generated themes directly to your clipboard for easy use.
- **Validated Imports**: Review parsed CSS, JSON, or single-color imports before applying them.
- **Actionable Errors**: CSS import failures identify the affected token and source line.
- **Semantic Token Editing**: Search and edit grouped shadcn tokens with light/dark theme support.
- **Accessibility Tools**: Contrast analysis with alpha compositing, actionable foreground fixes, and color-vision simulation.
- **Tailwind Exports**: Generate Tailwind v3 configuration and Tailwind v4 `@theme` mappings.
- **Accessibility Preview**: Simulate common color-vision deficiencies while reviewing contrast pairs.
- **Multi-format Export**: Copy or download CSS, JSON, Tailwind v3, and Tailwind v4 theme output.
- **Design-token Export**: Export Style Dictionary-compatible token JSON for downstream tooling.
- **Versioned Sharing**: Share read-only `/share` pages with a duplicate-and-edit workflow.
- **Repository and Browser Integrations**: Load public CSS/JSON URLs, sample colors with the browser EyeDropper API where available, and register optional theme plugins through typed adapters.
- **Deterministic Diffs**: Compare theme tokens, formats, radius, and alpha settings with stable output.
- **Component Gallery**: Preview common action, form, feedback, loading, empty, and disabled states.

## Technologies Used

- **Frontend**: React, Next.js, TypeScript
- **Styling**: Tailwind CSS, ShadCN
- **Icons**: Lucide React
- **Toast Notifications**: Sonner

## Getting Started

To get a local copy up and running, follow these steps:

### Prerequisites

- Node.js (version 20 or higher)
- npm (or Bun)
- [Bun](https://bun.sh/) (used to execute the test suite via `npm test`)

### Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/BarriosXJavier/tonemify.git
   ```

2. Navigate to the project directory:

   ```bash
   cd tonemify
   ```

3. Install the dependencies:

   ```bash
   npm install
   # or
   yarn install
   ```

    Note that for this project, I used Bun

4. Start the development server:

   ```bash
   npm run dev
   # or
   yarn dev
   ```

5. Open your browser and go to `http://localhost:3000`.

### Scripts & Verification

Run the baseline validation checks locally (no network access required, including production builds):

```bash
npm run typecheck  # TypeScript check (tsc --noEmit)
npm run lint       # ESLint flat config check
npm test           # Run unit and route smoke tests via bun test
npm run profile:editor # Record the synthetic slider/reducer performance profile
npm run build      # Production Next.js build (system-first sans font stack)
npm run validate   # Run typecheck, lint, test, and build in sequence
npm run theme:cli -- validate path/to/theme.css
npm run theme:cli -- export path/to/theme.css --format tailwind-v4
npm run theme:cli -- diff before.json after.json
```

The editor currently supports HSL and OKLCH output, versioned theme JSON, CSS/JSON file import for existing globals.css themes, local saved themes as named snapshots, versioned read-only share pages with duplicate/fork, semantic token search, review-before-apply imports, Tailwind v3/v4 and shadcn convention detection, accessibility checks with color-vision simulation, CSS/JSON/Tailwind/Style Dictionary exports, theme comparison, and a component-state gallery.

The versioned theme contract is documented in [`docs/theme.schema.json`](docs/theme.schema.json). The CLI uses the same browser serialization and validation layer for `validate`, `import`, `export`, and `diff` commands.

### How theme generation works

Tonemify generates a semantic light/dark token set from one primary color:

1. The input is normalized to a hue, saturation, and lightness seed. Hue wraps around the color wheel, while saturation and lightness are clamped to valid ranges.
2. The primary token keeps the seed hue and saturation. Surface tokens—background, card, popover, muted, secondary, and accent—use quieter saturation and controlled lightness so the interface does not become a single loud color field.
3. Status tokens use stable semantic hues: red for destructive, green for success, amber for warning, and blue for information. Chart tokens rotate around the seed hue to create a distinguishable series.
4. Each foreground token is selected by comparing neutral black and white candidates against its background using relative luminance. This prevents hard-coded white text from becoming unreadable on light primary colors and works for both light and dark modes.
5. Borders, inputs, rings, and sidebar tokens are derived from the same restrained surface scale. The result stays coherent while preserving the user’s chosen primary hue.

The generator stores colors internally as HSL-compatible values and can serialize the resulting theme as HSL, OKLCH, CSS variables, JSON, Tailwind, or Style Dictionary output. Accessibility analysis runs separately and can report or suggest fixes for the generated semantic pairs; generation itself guarantees a readable neutral foreground for its core surface/status pairs rather than silently modifying the user’s seed color.

## Usage

- **Creating a Theme**: Use the theme generator to create a new theme. Adjust the colors and settings as desired.
- **Saving a Theme**: Once you're satisfied with your theme, save it for future use.
- **Managing Themes**: Access your saved themes to edit or delete them as needed.

## Contributing

Contributions are welcome! If you have suggestions for improvements or new features, feel free to open an issue or submit a pull request.

1. Fork the repository.
2. Create your feature branch:

   ```bash
   git checkout -b feature/YourFeature
   ```

3. Commit your changes:

   ```bash
   git commit -m 'Add some feature'
   ```

4. Push to the branch:

   ```bash
   git push origin feature/YourFeature
   ```

5. Open a pull request.

## Contact

- **Author**: David
- **Email**: [email](mailto:muriithid05@gmail.com)
- **GitHub**: [BarriosXJavier](https://github.com/BarriosXJavier)

Feel free to reach out if you have any questions or feedback!
