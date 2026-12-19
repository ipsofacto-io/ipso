# ipso diagrams

Apply this standard to every new or revised ipso diagram, including documentation, product UI, articles, READMEs and exports. Leave unrelated figures alone. Use this project standard instead of a personal diagram skill or a tool's default theme.

## Choose the diagram before drawing

1. State the reader's question and the relationship they need to see. Verify the actors, inputs, outputs and boundaries against the implementation or public specification.
2. Choose the simplest structure that answers the question. Use a branching flow for alternative paths, a sequence for message order, a timeline for dates, a state diagram for transitions or a containment map for ownership. Explain the choice briefly before implementing it.
3. Check what the picture implies. For example, the CLI runs on a laptop **or** a CI runner. A chain from laptop to CI to server would incorrectly imply that all three are required.

## Match the visual language, not the layout

Use [How ipso works](docs-site/content/docs/explanation/architecture.mdx) as the visual reference. Inspect [ArchitectureFigure](docs-site/app/components/ArchitectureFigure.tsx), [its stylesheet](docs-site/app/components/architecture-figure.css) and the [theme tokens](docs-site/app/brand/styles/tokens.css). The landing illustration sets the same visual tone. Neither its stacked plates nor the architecture figure's central circle and forks are templates.

- Use warm themed surfaces, ink outlines, soft charcoal gradients, restrained pink glows around focal points and a faint, fading dot grid. Keep labels on clear backgrounds. Use the official wordmark only when ipso itself is an actor.
- Use `--rosa` and `--fucsia` for emphasis and incoming paths, `--menta-strong` for outgoing paths or success, and `--carminio` for failures. Use the theme variants, not fixed light-mode colors.
- When a diagram names a tool, product or provider, use that project's official icon from local reviewed artwork and keep the product name visible beside the icon. Do not fetch vendor icons at runtime. Record the artwork notices with the figure. Use generic vector line icons only for unnamed concepts.
- Use fine connectors, deliberate arrowheads and visible junctions. Distinguish optional paths with dashes and explicit labels. Never rely on color or glow alone to convey meaning.
- Set labels and explanations in Instrument Sans. Reserve JetBrains Mono for commands, identifiers and short technical captions.

## Verify the result

- On the web, prefer semantic HTML for text and responsive SVG and CSS for geometry. Use local assets, respect the site's content security policy and keep the explanation readable without JavaScript. For static exports, preserve the same hierarchy and provide an accessible description.
- Reflow labels and reroute connectors on narrow screens instead of shrinking a desktop drawing. Preserve the controls and reduced-motion behavior of interactive scenes.
- Inspect the rendered diagram in light and dark themes at its actual desktop and phone widths (736 px and 288 px of content in the docs). Check contrast, arrow direction, overlaps, clipping and horizontal overflow. Verify that the caption or surrounding prose explains the same relationships without the graphic.
